# Configuration
$EC2_HOST = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$EC2_USER = "ec2-user"
$KEY_FILE = "backend.pem"
$BACKEND_DIR = "../backend"
$WEB_ABI_DIR = "../web/abi"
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

# Copy .env file to the correct location
Write-Host "Copying .env file to the correct location..."
ssh -i $KEY_FILE -o StrictHostKeyChecking=no ec2-user@$EC2_HOST "cp /home/ec2-user/paca-models-backend/.env /home/ec2-user/paca-models-backend/dist/.env"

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

# Install dependencies and build
cd /home/ec2-user/paca-models-backend
npm install
npm run build

# Verify the correct path exists
ls -la dist/src/
if [ ! -f dist/src/server.js ]; then
  echo "ERROR: server.js not found in expected location"
  exit 1
fi

# Copy .env file to the correct location and set up environment variables
cp .env dist/.env
cp .env dist/src/.env
chmod 600 dist/.env
chmod 600 dist/src/.env

# Create environment file for PM2
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps : [{
    name: 'paca-backend',
    script: 'dist/src/server.js',
    env: {
      NODE_ENV: 'production',
      MONGO_URI: 'mongodb://127.0.0.1:27017/huggingface_db',
      RPC_URL: 'https://mainnet.base.org',
      BASE_MAINNET_RPC_URL: 'https://mainnet.base.org',
      BASESCAN_API_KEY: '${BASESCAN_API_KEY}'
    }
  }]
};
EOF

# Install PM2 globally and configure
npm install -g pm2
pm2 delete paca-backend || true

# Start the application with PM2 using the ecosystem file
pm2 start ecosystem.config.js
pm2 save
pm2 startup systemd -u ec2-user --hp /home/ec2-user

# Set up SSL certificates
sudo mkdir -p /etc/nginx/ssl
sudo cp $REMOTE_DIR/ssl/server.crt /etc/nginx/ssl/
sudo cp $REMOTE_DIR/ssl/server.key /etc/nginx/ssl/
sudo chmod 600 /etc/nginx/ssl/server.key

# Configure Nginx
sudo rm -f /etc/nginx/conf.d/*.conf
sudo cp $REMOTE_DIR/nginx.conf /etc/nginx/conf.d/paca-backend.conf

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