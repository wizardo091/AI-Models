# Redeploy Backend with Proper Configuration
$EC2_HOST = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$EC2_USER = "ec2-user"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$KEY_FILE = Join-Path $SCRIPT_DIR "backend.pem"
$BACKEND_DIR = Join-Path (Split-Path -Parent $SCRIPT_DIR) "backend"
$WEB_ABI_DIR = Join-Path (Split-Path -Parent $SCRIPT_DIR) "web/abi"
$REMOTE_DIR = "/home/ec2-user/paca-models-backend"

# Show configuration for logging purposes
Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "Redeploying backend to $EC2_HOST" -ForegroundColor Cyan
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

# Create a temporary deployment directory
$TEMP_DEPLOY_DIR = "temp-deploy"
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

# Fix the path to the ABI files in tokenService.ts
$tokenServicePath = "$TEMP_DEPLOY_DIR\src\services\tokenService.ts"
$tokenServiceContent = Get-Content $tokenServicePath -Raw
$tokenServiceContent = $tokenServiceContent -replace "../../../web/abi/Bonding.json", "../../abi/Bonding.json"
$tokenServiceContent = $tokenServiceContent -replace "../../../web/abi/FERC20.json", "../../abi/FERC20.json"
$tokenServiceContent | Set-Content $tokenServicePath

# Transfer the files to the EC2 instance
Write-Host "Transferring files to EC2 instance..."
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" "rm -rf $REMOTE_DIR/*"
scp -i $KEY_FILE -r "$TEMP_DEPLOY_DIR\*" "$EC2_USER@$EC2_HOST`:$REMOTE_DIR/"

# Update environment variables in the .env file
Write-Host "Updating environment variables..."
$apiKeyValue = $env:BASESCAN_API_KEY
$rpcUrl = "https://mainnet.base.org"
$bondingContractAddress = "0x98A27F70e867d77ad8647528Cb6dD3e17C465441"
Write-Host "API Key is set and will be configured on the server" -ForegroundColor Green

$sshEnvCommand = @"
cat > $REMOTE_DIR/.env << EOF
BASESCAN_API_KEY=$apiKeyValue
BASE_MAINNET_RPC_URL=$rpcUrl
RPC_URL=$rpcUrl
PORT=3001
BONDING_CONTRACT_ADDRESS=$bondingContractAddress
EOF
"@

ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $sshEnvCommand

# Build and run the backend
$redeployCommand = @"
# Change to the backend directory
cd $REMOTE_DIR

# Install dependencies
npm install

# Build the project
npm run build

# Create dist directory if it doesn't exist
mkdir -p dist

# Copy .env to dist
cp .env dist/.env

# Create ecosystem.config.js for PM2
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps : [{
    name: 'paca-backend',
    script: 'dist/server.js',
    env: {
      NODE_ENV: 'production',
      RPC_URL: '$rpcUrl',
      BASE_MAINNET_RPC_URL: '$rpcUrl',
      BASESCAN_API_KEY: '$apiKeyValue',
      BONDING_CONTRACT_ADDRESS: '$bondingContractAddress',
      PORT: '3001'
    }
  }]
};
EOF

# Stop any existing PM2 processes
pm2 delete all || true

# Start the application with PM2
pm2 start ecosystem.config.js
pm2 save

# Fix Nginx configuration
sudo tee /etc/nginx/nginx.conf > /dev/null << 'EOF'
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log;
pid /run/nginx.pid;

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

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    server {
        listen       80;
        server_name  backend.alpacanetwork.ai;
        root         /usr/share/nginx/html;

        # CORS headers
        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization' always;

        # Handle OPTIONS method
        if (\$request_method = 'OPTIONS') {
            add_header 'Access-Control-Allow-Origin' '*' always;
            add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
            add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization' always;
            add_header 'Access-Control-Max-Age' 1728000;
            add_header 'Content-Type' 'text/plain; charset=utf-8';
            add_header 'Content-Length' 0;
            return 204;
        }

        location / {
            proxy_pass http://127.0.0.1:3001;
            proxy_http_version 1.1;
            proxy_set_header Host \$host;
            proxy_set_header X-Real-IP \$remote_addr;
            proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto \$scheme;
        }
    }
}
EOF

# Remove any existing configuration files to avoid conflicts
sudo rm -f /etc/nginx/conf.d/*.conf

# Restart Nginx
sudo systemctl restart nginx

# Check if the server is running
echo "Checking backend service status..."
pm2 list

# Wait a moment for the service to start
sleep 5

# Test API
echo "Testing API tokens endpoint directly..."
curl http://localhost:3001/api/tokens | head -20

# Test via Nginx
echo "Testing API tokens endpoint via Nginx..."
curl http://localhost/api/tokens | head -20

# Show logs
echo "Backend logs:"
pm2 logs paca-backend --lines 20 --nostream || true
"@

# Convert Windows line endings to Unix
$redeployCommand = $redeployCommand -replace "`r`n", "`n"
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $redeployCommand

# Clean up
Write-Host "Cleaning up..."
Remove-Item -Path $TEMP_DEPLOY_DIR -Recurse -Force

Write-Host "Redeployment completed!" -ForegroundColor Green 