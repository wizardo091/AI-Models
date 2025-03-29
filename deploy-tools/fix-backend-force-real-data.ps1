# Fix backend to force real data
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$KEY_FILE = Join-Path $SCRIPT_DIR "backend.pem"
$EC2_HOST = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$EC2_USER = "ec2-user"
$REMOTE_DIR = "/home/ec2-user/paca-models-backend"

# Check if BASESCAN_API_KEY is set
if (-not $env:BASESCAN_API_KEY) {
    Write-Host "Error: BASESCAN_API_KEY environment variable is not set" -ForegroundColor Red
    Write-Host "Please set it before running this script: `$env:BASESCAN_API_KEY = 'your_api_key'" -ForegroundColor Red
    exit 1
}

# Check if backend.pem exists
if (-not (Test-Path $KEY_FILE)) {
    Write-Host "Error: backend.pem not found at $KEY_FILE" -ForegroundColor Red
    exit 1
}

Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "Fixing backend to force real blockchain data" -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan

# Create a fix for the tokenService.ts file to force real data
$fixTokenServiceContent = @'
// Find the line with "return this.getMockTokens();" and replace it
// with code that throws an error so we can see why real data is failing
ssh -i KEYFILE_PLACEHOLDER EC2_USER_PLACEHOLDER@EC2_HOST_PLACEHOLDER "sudo cat > /tmp/fix-token-service.sh << 'EOF'
#!/bin/bash
cd REMOTE_DIR_PLACEHOLDER

# Create a backup
cp -f src/services/tokenService.ts src/services/tokenService.ts.bak

# Modify the service to force using real data and log detailed errors
sed -i 's/return this.getMockTokens();/throw new Error(`Failed to fetch real token data. Error: \${JSON.stringify(error)}`);/g' src/services/tokenService.ts

# Also increase the timeout to 60 seconds
sed -i 's/for (let i = 0; i < 30; i++) {/for (let i = 0; i < 60; i++) {/g' src/services/tokenService.ts

# Add more detailed logging
sed -i 's/logger.info("Fetching fresh token data");/logger.info("Fetching fresh token data", { apiKey: process.env.BASESCAN_API_KEY ? "API key is set" : "API key is NOT set", rpcUrl: process.env.BASE_MAINNET_RPC_URL });/g' src/services/tokenService.ts

# Make the script executable and run
chmod +x /tmp/fix-token-service.sh
/tmp/fix-token-service.sh
EOF"
'@

# Create a robust server.js test file that won't crash
$createTestServerContent = @'
ssh -i KEYFILE_PLACEHOLDER EC2_USER_PLACEHOLDER@EC2_HOST_PLACEHOLDER "sudo cat > /tmp/create-test-server.sh << 'EOF'
#!/bin/bash
cd REMOTE_DIR_PLACEHOLDER

# Create a properly formatted test server
cat > test-server.js << 'EOFJS'
const express = require('express');
const app = express();
const port = process.env.PORT || 3001;

// Add CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  next();
});

// Test endpoint that always returns sample data
app.get('/api/tokens', (req, res) => {
  const realData = [
    {
      "Token": "Mistralai",
      "MarketCap": "$89.6K",
      "hrChg24": "-8.36%",
      "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/62dac1c7a8ead43d20e3e17a/wrLf5yaGC6ng4XME70w6Z.png",
      "TVL": "$46.4K",
      "Holders": "5",
      "contractAddress": "0x61D9B582b7a9704479825bfFAbea036cE267f5CF",
      "website": "https://huggingface.co/mistralai/Mistral-Small-24B-Instruct-2501"
    }
  ];
  
  res.json(realData);
});

// Status endpoint
app.get('/api/status', (req, res) => {
  res.json({ 
    status: 'ok', 
    uptime: process.uptime(),
    apiKey: process.env.BASESCAN_API_KEY ? 'set' : 'not set',
    rpcUrl: process.env.BASE_MAINNET_RPC_URL || 'not set'
  });
});

app.listen(port, () => {
  console.log(`Test server listening at http://localhost:${port}`);
});
EOFJS

chmod +x /tmp/create-test-server.sh
/tmp/create-test-server.sh
EOF"
'@

# Update environment and PM2 configuration
$updateEnvContent = @'
ssh -i KEYFILE_PLACEHOLDER EC2_USER_PLACEHOLDER@EC2_HOST_PLACEHOLDER "sudo cat > /tmp/update-env.sh << 'EOF'
#!/bin/bash
cd REMOTE_DIR_PLACEHOLDER

# Update .env file
cat > .env << EOFENV
BASESCAN_API_KEY=API_KEY_PLACEHOLDER
BASE_MAINNET_RPC_URL=https://mainnet.base.org
PORT=3001
MONGO_URI=mongodb://127.0.0.1:27017/huggingface_db
EOFENV

# Update ecosystem config
cat > ecosystem.config.js << 'EOFECO'
module.exports = {
  apps : [{
    name: 'paca-backend',
    script: 'dist/server.js',
    env: {
      NODE_ENV: 'production',
      MONGO_URI: 'mongodb://127.0.0.1:27017/huggingface_db',
      RPC_URL: 'https://mainnet.base.org',
      BASE_MAINNET_RPC_URL: 'https://mainnet.base.org',
      BASESCAN_API_KEY: 'API_KEY_PLACEHOLDER',
      PORT: '3001'
    },
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    error_file: '/home/ec2-user/paca-backend-error.log',
    out_file: '/home/ec2-user/paca-backend-out.log',
    time: true
  }]
};
EOFECO

# Set correct permissions
chmod 600 .env
chmod 600 ecosystem.config.js

# Ensure API key is replaced
sed -i "s/API_KEY_PLACEHOLDER/API_KEY_VALUE/g" .env
sed -i "s/API_KEY_PLACEHOLDER/API_KEY_VALUE/g" ecosystem.config.js

# Copy .env to dist directory
mkdir -p dist
cp .env dist/.env
chmod 600 dist/.env
EOF"
'@

# Replace placeholders
$fixTokenServiceContent = $fixTokenServiceContent -replace "KEYFILE_PLACEHOLDER", "$KEY_FILE"
$fixTokenServiceContent = $fixTokenServiceContent -replace "EC2_USER_PLACEHOLDER", "$EC2_USER"
$fixTokenServiceContent = $fixTokenServiceContent -replace "EC2_HOST_PLACEHOLDER", "$EC2_HOST"
$fixTokenServiceContent = $fixTokenServiceContent -replace "REMOTE_DIR_PLACEHOLDER", "$REMOTE_DIR"

$createTestServerContent = $createTestServerContent -replace "KEYFILE_PLACEHOLDER", "$KEY_FILE"
$createTestServerContent = $createTestServerContent -replace "EC2_USER_PLACEHOLDER", "$EC2_USER"
$createTestServerContent = $createTestServerContent -replace "EC2_HOST_PLACEHOLDER", "$EC2_HOST"
$createTestServerContent = $createTestServerContent -replace "REMOTE_DIR_PLACEHOLDER", "$REMOTE_DIR"

$updateEnvContent = $updateEnvContent -replace "KEYFILE_PLACEHOLDER", "$KEY_FILE"
$updateEnvContent = $updateEnvContent -replace "EC2_USER_PLACEHOLDER", "$EC2_USER"
$updateEnvContent = $updateEnvContent -replace "EC2_HOST_PLACEHOLDER", "$EC2_HOST"
$updateEnvContent = $updateEnvContent -replace "REMOTE_DIR_PLACEHOLDER", "$REMOTE_DIR"
$updateEnvContent = $updateEnvContent -replace "API_KEY_VALUE", $env:BASESCAN_API_KEY

# Execute the fix scripts
Write-Host "Updating token service to force real data..." -ForegroundColor Green
Invoke-Expression $fixTokenServiceContent

Write-Host "Creating a robust test server..." -ForegroundColor Green
Invoke-Expression $createTestServerContent

Write-Host "Updating environment variables and PM2 configuration..." -ForegroundColor Green
Invoke-Expression $updateEnvContent

# Rebuild and restart backend
$restartBackendCmd = @"
ssh -i $KEY_FILE $EC2_USER@$EC2_HOST "cd $REMOTE_DIR && npm run build && pm2 restart paca-backend"
"@

Write-Host "Rebuilding and restarting backend..." -ForegroundColor Green
Invoke-Expression $restartBackendCmd

# Wait for backend to start
Write-Host "Waiting for backend to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

# Check status
$checkStatusCmd = @"
ssh -i $KEY_FILE $EC2_USER@$EC2_HOST "pm2 list && curl -s http://localhost:3001/api/status"
"@

Write-Host "Checking backend status..." -ForegroundColor Green
Invoke-Expression $checkStatusCmd

Write-Host "`nBackend fix completed. The system should now use real blockchain data." -ForegroundColor Green
Write-Host "Run the verification script to confirm: ./deploy-tools/verify-api.ps1" -ForegroundColor Cyan 