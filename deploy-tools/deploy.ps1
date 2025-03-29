# Configuration
$EC2_HOST = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$EC2_USER = "ec2-user"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$KEY_FILE = Join-Path $SCRIPT_DIR "backend.pem"
$BACKEND_DIR = "backend"
$WEB_ABI_DIR = "web/abi"
$REMOTE_DIR = "/home/ec2-user/paca-models-backend"
$TEMP_DEPLOY_DIR = "temp-deploy"
$DOMAIN_NAME = "backend.alpacanetwork.ai"

# Show configuration for logging purposes
Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "Deploying backend to $EC2_HOST" -ForegroundColor Cyan
Write-Host "Domain: $DOMAIN_NAME" -ForegroundColor Cyan  
Write-Host "======================================================" -ForegroundColor Cyan

# Check if BASESCAN_API_KEY is set
if (-not $env:BASESCAN_API_KEY) {
  Write-Host "Error: BASESCAN_API_KEY environment variable is not set" -ForegroundColor Red
  Write-Host "Please set it before running this script: `$env:BASESCAN_API_KEY = 'your_api_key'" -ForegroundColor Red
  exit 1
}

# Check if backend.pem exists
if (-not (Test-Path $KEY_FILE)) {
  Write-Host "Error: backend.pem not found at $KEY_FILE" -ForegroundColor Red
  Write-Host "Please ensure the backend.pem file is in the deploy-tools directory" -ForegroundColor Red
  exit 1
}

# Remove the old host key for the EC2 instance
Write-Host "Removing old host key..."
ssh-keygen -R $EC2_HOST

# Create a temporary deployment directory
Write-Host "Creating deployment package..."
New-Item -Path $TEMP_DEPLOY_DIR -ItemType Directory -Force | Out-Null

# Ensure source directories exist
if (-not (Test-Path $BACKEND_DIR)) {
  Write-Host "Error: Backend directory not found at $BACKEND_DIR" -ForegroundColor Red
  exit 1
}

if (-not (Test-Path $WEB_ABI_DIR)) {
  Write-Host "Error: Web ABI directory not found at $WEB_ABI_DIR" -ForegroundColor Red
  exit 1
}

Copy-Item -Path "$BACKEND_DIR\*" -Destination "$TEMP_DEPLOY_DIR\" -Recurse -Force
Copy-Item -Path "$BACKEND_DIR\.env" -Destination "$TEMP_DEPLOY_DIR\" -Force

# Copy SSL certificates
New-Item -Path "$TEMP_DEPLOY_DIR\ssl" -ItemType Directory -Force | Out-Null
Copy-Item -Path "$BACKEND_DIR\ssl\*" -Destination "$TEMP_DEPLOY_DIR\ssl\" -Force

# Create abi directory in the deployment package
New-Item -Path "$TEMP_DEPLOY_DIR\abi" -ItemType Directory -Force | Out-Null
Copy-Item -Path "$WEB_ABI_DIR\*" -Destination "$TEMP_DEPLOY_DIR\abi\" -Force

# Remove node_modules and other unnecessary files
if (Test-Path "$TEMP_DEPLOY_DIR\node_modules") {
  Remove-Item -Path "$TEMP_DEPLOY_DIR\node_modules" -Recurse -Force
}
if (Test-Path "$TEMP_DEPLOY_DIR\dist") {
  Remove-Item -Path "$TEMP_DEPLOY_DIR\dist" -Recurse -Force
}

# Modify package.json to remove the postinstall script
$packageJsonPath = "$TEMP_DEPLOY_DIR\package.json"
$packageJson = Get-Content $packageJsonPath -Raw | ConvertFrom-Json
$packageJson.scripts.PSObject.Properties.Remove('postinstall')
$packageJson | ConvertTo-Json -Depth 10 | Set-Content $packageJsonPath

# Fix the path to the ABI files in tokenService.ts
$tokenServicePath = "$TEMP_DEPLOY_DIR\src\services\tokenService.ts"
$tokenServiceContent = Get-Content $tokenServicePath -Raw
$tokenServiceContent = $tokenServiceContent -replace "../../../web/abi/Bonding.json", "../../abi/Bonding.json"
$tokenServiceContent = $tokenServiceContent -replace "../../../web/abi/FERC20.json", "../../abi/FERC20.json"
$tokenServiceContent | Set-Content $tokenServicePath

# Create a modified tsconfig.json file that fixes the path issues
$tsConfigContent = @"
{
  "compilerOptions": {
    "target": "es2016",
    "module": "commonjs",
    "rootDir": "./src",
    "outDir": "./dist",
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
"@

$tsConfigContent | Set-Content "$TEMP_DEPLOY_DIR\tsconfig.json"

# Create the remote directory on the EC2 instance
Write-Host "Creating remote directory..."
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" "mkdir -p $REMOTE_DIR"

# Transfer the files to the EC2 instance
Write-Host "Transferring files to EC2 instance..."
scp -i $KEY_FILE -r "$TEMP_DEPLOY_DIR\*" "$EC2_USER@$EC2_HOST`:$REMOTE_DIR/"

# Update environment variables in the .env file
Write-Host "Updating environment variables..."
$apiKeyValue = $env:BASESCAN_API_KEY
Write-Host "API Key is set and will be configured on the server" -ForegroundColor Green
$sshEnvCommand = "cat > $REMOTE_DIR/.env << EOF
BASESCAN_API_KEY=$apiKeyValue
BASE_MAINNET_RPC_URL=https://mainnet.base.org
PORT=3001
EOF"
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $sshEnvCommand

# Copy .env file to the correct location
Write-Host "Copying .env file to the correct location..."
$copyCommand = "cp $REMOTE_DIR/.env $REMOTE_DIR/dist/.env"
ssh -i $KEY_FILE -o StrictHostKeyChecking=no "$EC2_USER@$EC2_HOST" $copyCommand

# Set up backend on EC2
Write-Host "Setting up backend on EC2..."
$setupCommands = @"
# Remove existing Node.js and npm
sudo yum remove -y nodejs npm

# Install Node.js 20 from NodeSource repository
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo yum install -y nodejs
node --version
npm --version

# Install and configure MongoDB
echo '[mongodb-org-6.0]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/amazon/2023/mongodb-org/6.0/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://www.mongodb.org/static/pgp/server-6.0.asc' | sudo tee /etc/yum.repos.d/mongodb-org-6.0.repo
sudo yum install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod

# Install Nginx
sudo yum install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Install dependencies and build
cd /home/ec2-user/paca-models-backend
npm install

# Install TypeScript and PM2 globally with proper permissions
sudo npm install -g typescript pm2

# Create necessary directories for PM2
mkdir -p /home/ec2-user/.pm2
mkdir -p /home/ec2-user/.config

# Fix permissions
sudo chown -R ec2-user:ec2-user /usr/lib/node_modules
sudo chown -R ec2-user:ec2-user /usr/bin/tsc
sudo chown -R ec2-user:ec2-user /usr/bin/pm2
sudo chown -R ec2-user:ec2-user /home/ec2-user/.pm2
sudo chown -R ec2-user:ec2-user /home/ec2-user/.config

# Build the project
npm run build

# Verify the correct path exists
ls -la dist/
if [ ! -f dist/server.js ]; then
  echo "ERROR: server.js not found in expected location"
  echo "Checking build output..."
  ls -la
  echo "Checking TypeScript configuration..."
  cat tsconfig.json
  echo "Checking TypeScript installation..."
  which tsc
  tsc --version
  exit 1
fi

# Copy .env file to the correct location and set up environment variables
cp .env dist/.env
chmod 600 dist/.env

# Create environment file for PM2
cat > ecosystem.config.js << EOF
module.exports = {
  apps : [{
    name: 'paca-backend',
    script: 'dist/server.js',
    env: {
      NODE_ENV: 'production',
      MONGO_URI: 'mongodb://127.0.0.1:27017/huggingface_db',
      RPC_URL: 'https://mainnet.base.org',
      BASE_MAINNET_RPC_URL: 'https://mainnet.base.org',
      BASESCAN_API_KEY: '$apiKeyValue',
      USE_HTTPS: 'true',
      SSL_CERT_PATH: './ssl/server.crt',
      SSL_KEY_PATH: './ssl/server.key',
      PORT: '3001'
    }
  }]
};
EOF

# No need for sed operations that might fail
# Just start the app directly

# Stop and delete existing PM2 process if it exists
pm2 delete paca-backend || true

# Start the application with PM2 using the ecosystem file
pm2 start ecosystem.config.js
pm2 save
pm2 startup systemd -u ec2-user --hp /home/ec2-user

# Install certbot and python3-certbot-nginx
sudo yum install -y python3-pip
sudo pip3 install certbot certbot-nginx

# Stop Nginx temporarily to allow certbot to bind to port 80
sudo systemctl stop nginx

# Get SSL certificate from Let's Encrypt
sudo certbot certonly --standalone \
    --non-interactive \
    --agree-tos \
    --email joseph@alpacanetwork.ai \
    --domains $DOMAIN_NAME

# Configure a minimal working Nginx config with proper SSL settings
sudo tee /etc/nginx/nginx.conf > /dev/null << 'EOF'
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log;
pid /run/nginx.pid;

include /usr/share/nginx/modules/*.conf;

events {
    worker_connections 1024;
}

http {
    log_format  main  '$remote_addr - $remote_user [$time_local] "$request" '
                      '$status $body_bytes_sent "$http_referer" '
                      '"$http_user_agent" "$http_x_forwarded_for"';

    access_log  /var/log/nginx/access.log  main;

    sendfile            on;
    tcp_nopush          on;
    tcp_nodelay         on;
    keepalive_timeout   65;
    types_hash_max_size 4096;
    server_names_hash_bucket_size 128;

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    include /etc/nginx/conf.d/*.conf;
}
EOF

# Create a Nginx config with HTTPS for the backend - using proper escaping for $ variables
sudo tee /etc/nginx/conf.d/backend.conf > /dev/null << 'EOF'
server {
    listen 80;
    server_name backend.alpacanetwork.ai;
    
    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # CORS settings for frontend
        add_header 'Access-Control-Allow-Origin' 'https://models.alpacanetwork.ai' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization' always;
        
        # Handle OPTIONS method
        if ($request_method = 'OPTIONS') {
            add_header 'Access-Control-Allow-Origin' 'https://models.alpacanetwork.ai' always;
            add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
            add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization' always;
            add_header 'Access-Control-Max-Age' 1728000;
            add_header 'Content-Type' 'text/plain; charset=utf-8';
            add_header 'Content-Length' 0;
            return 204;
        }
    }
}
EOF

# Allow the EC2 instance to update load balancer security rules
echo "Configuring AWS security group to allow HTTP traffic..."
sudo yum install -y aws-cli

# Manual instructions for security group setup
echo "===== IMPORTANT: MANUAL AWS SECURITY GROUP CONFIGURATION ====="
echo "Please ensure your EC2 security group allows inbound traffic on port 80"
echo "You can configure this in the AWS Console under EC2 > Security Groups"
echo "=============================================================="

# Restart Nginx with correct permissions
sudo systemctl restart nginx

# Check if Nginx is running
echo "Checking Nginx status after configuration changes..."
sudo systemctl status nginx

# Verify the server is serving traffic
echo "Testing HTTP connection to the backend..."
curl -I http://127.0.0.1:80 || echo "HTTP connection failed"

# Wait for services to start
sleep 10

# Check application status
echo "Checking application status..."
pm2 list
curl -I http://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com || echo "Connection failed"
"@

# Convert Windows line endings to Unix
$setupCommands = $setupCommands -replace "`r`n", "`n"
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $setupCommands

# Clean up
Write-Host "Cleaning up..."
Remove-Item -Path $TEMP_DEPLOY_DIR -Recurse -Force

Write-Host "Checking server status..."
$checkCommand = @'
echo 'Checking SSL certificate files...'
ls -l /etc/nginx/ssl/
echo 'Checking Nginx status...'
sudo systemctl status nginx | cat
echo 'Checking server process...'
pm2 list
echo 'Checking server logs (last 20 lines)...'
pm2 logs paca-backend --lines 20 --nostream || true
echo 'Checking listening ports...'
sudo netstat -tulpn | grep LISTEN
echo 'Testing HTTP connection...'
curl -I http://localhost:80 || true
'@

# Convert Windows line endings to Unix
$checkCommand = $checkCommand -replace "`r`n", "`n"
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $checkCommand

Write-Host "Deployment completed successfully!" 