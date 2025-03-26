# Configuration
$EC2_HOST = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$EC2_USER = "ec2-user"
$KEY_FILE = "deploy-tools/backend.pem"
$BACKEND_DIR = "backend"
$WEB_ABI_DIR = "web/abi"
$REMOTE_DIR = "/home/ec2-user/paca-models-backend"
$TEMP_DEPLOY_DIR = "temp-deploy"

# Check if BASESCAN_API_KEY is set
if (-not $env:BASESCAN_API_KEY) {
  Write-Host "Error: BASESCAN_API_KEY environment variable is not set" -ForegroundColor Red
  Write-Host "Please set it before running this script: `$env:BASESCAN_API_KEY = 'your_api_key'" -ForegroundColor Red
  exit 1
}

# Create a temporary deployment directory
Write-Host "Creating deployment package..."
New-Item -Path $TEMP_DEPLOY_DIR -ItemType Directory -Force | Out-Null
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
    "rootDir": "./",
    "outDir": "./dist",
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*", "abi/**/*"],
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
$sshEnvCommand = @"
echo 'BASESCAN_API_KEY=$($env:BASESCAN_API_KEY)' >> $REMOTE_DIR/.env
echo 'BASE_MAINNET_RPC_URL=https://mainnet.base.org' >> $REMOTE_DIR/.env
"@
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $sshEnvCommand

# Set up backend on EC2
Write-Host "Setting up backend on EC2..."
$setupCommands = @"
# Install Node.js 16
curl -fsSL https://rpm.nodesource.com/setup_16.x | sudo bash -
sudo yum install -y nodejs

# Install MongoDB
sudo tee /etc/yum.repos.d/mongodb-org-6.0.repo << EOF
[mongodb-org-6.0]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/amazon/2023/mongodb-org/6.0/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://www.mongodb.org/static/pgp/server-6.0.asc
EOF

sudo yum install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod

# Install PM2 globally
sudo npm uninstall -g pm2
sudo npm install -g pm2@latest

# Set up environment variables
cat > $REMOTE_DIR/.env << EOF
NODE_ENV=production
MONGO_URI=mongodb://127.0.0.1:27017/huggingface_db
BASESCAN_API_KEY=$($env:BASESCAN_API_KEY)
BASE_MAINNET_RPC_URL=https://mainnet.base.org
RPC_URL=https://mainnet.base.org
EOF

# Install dependencies and build
cd $REMOTE_DIR
npm install
npm run build

# Start the application with PM2
pm2 delete paca-backend || true
pm2 start dist/src/server.js --name paca-backend --interpreter node
pm2 save
pm2 startup | grep -v "sudo" | bash

# Set up SSL certificates
sudo mkdir -p /etc/nginx/ssl
sudo cp $REMOTE_DIR/ssl/server.crt /etc/nginx/ssl/
sudo cp $REMOTE_DIR/ssl/server.key /etc/nginx/ssl/
sudo chmod 600 /etc/nginx/ssl/server.key

# Configure Nginx
sudo rm -f /etc/nginx/conf.d/*.conf
sudo tee /etc/nginx/conf.d/paca-backend.conf << 'EOF'
server {
    listen 80;
    server_name ec2-51-20-108-61.eu-north-1.compute.amazonaws.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl;
    server_name ec2-51-20-108-61.eu-north-1.compute.amazonaws.com;

    ssl_certificate /etc/nginx/ssl/server.crt;
    ssl_certificate_key /etc/nginx/ssl/server.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
    }
}
EOF

# Test and reload Nginx
sudo nginx -t && sudo systemctl reload nginx

# Check application status
echo "Checking application status..."
pm2 list
curl -k -I https://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com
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
echo 'Testing HTTPS connection...'
curl -k -I https://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com || true
'@

# Convert Windows line endings to Unix
$checkCommand = $checkCommand -replace "`r`n", "`n"
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $checkCommand

Write-Host "Deployment completed successfully!" 