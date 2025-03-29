###############################################################
# Unified Deployment and API Management Script
# This script consolidates the functionality of multiple scripts
###############################################################

param (
    [Parameter()]
    [ValidateSet("deploy-backend", "deploy-simple", "deploy-combined", "fix-nginx", "verify-apis")]
    [string]$Action = "verify-apis",
    
    [Parameter()]
    [string]$Environment = "production"
)

# Configuration
$EC2_INSTANCE = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$SSH_KEY = "$PSScriptRoot\backend.pem"
$SSH_USER = "ec2-user"

# Helper function for testing API endpoints
function Test-ApiEndpoint {
    param (
        [string]$Name,
        [string]$Url
    )
    
    Write-Host "Testing $Name..." -ForegroundColor Cyan
    try {
        $response = Invoke-WebRequest -Uri $Url -Method GET -UseBasicParsing
        Write-Host "Status Code: $($response.StatusCode)" -ForegroundColor Green
        Write-Host "Response: $($response.Content.Substring(0, [Math]::Min(200, $response.Content.Length)))...`n" -ForegroundColor White
        return $true
    }
    catch {
        Write-Host "Error accessing $Name : $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            Write-Host "Status Code: $($_.Exception.Response.StatusCode)" -ForegroundColor Red
        }
        Write-Host "`n"
        return $false
    }
}

# Function to verify all API endpoints
function Verify-AllApis {
    param(
        [string]$BaseUrl = "https://backend.alpacanetwork.ai"
    )
    
    Write-Host "======================================================" -ForegroundColor Green
    Write-Host "Verifying ALL API Endpoints on $BaseUrl" -ForegroundColor Green 
    Write-Host "======================================================" -ForegroundColor Green

    $endpointsStatus = @{
        "UDF API"         = $false
        "Tokens API"      = $false
        "Auth API"        = $false
        "Assets API"      = $false
        "Portfolio API"   = $false
        "Huggingface API" = $false
    }

    # 1. Test UDF API Endpoints
    Write-Host "======== UDF API ENDPOINTS ========" -ForegroundColor Yellow
    $endpointsStatus["UDF API"] = (
        (Test-ApiEndpoint "UDF Health Endpoint" "$BaseUrl/api/udf/health") -and
        (Test-ApiEndpoint "UDF Config Endpoint" "$BaseUrl/api/udf/config") -and
        (Test-ApiEndpoint "UDF Symbols Endpoint" "$BaseUrl/api/udf/symbols?symbol=MISTRAL") -and
        (Test-ApiEndpoint "UDF History Endpoint" "$BaseUrl/api/udf/history?symbol=MISTRAL&resolution=D&from=1609459200&to=1614556800")
    )

    # 2. Test Token API Endpoints
    Write-Host "======== TOKEN API ENDPOINTS ========" -ForegroundColor Yellow
    $endpointsStatus["Tokens API"] = (
        (Test-ApiEndpoint "Tokens List Endpoint" "$BaseUrl/api/tokens") -and
        (Test-ApiEndpoint "Token Detail Endpoint" "$BaseUrl/api/tokens/holders/0x0000000000000000000000000000000000000000")
    )

    # 3. Test Auth API Endpoints
    Write-Host "======== AUTH API ENDPOINTS ========" -ForegroundColor Yellow
    $endpointsStatus["Auth API"] = (Test-ApiEndpoint "Auth Status Endpoint" "$BaseUrl/api/auth/status")

    # 4. Test Assets API Endpoints
    Write-Host "======== ASSETS API ENDPOINTS ========" -ForegroundColor Yellow
    $endpointsStatus["Assets API"] = (Test-ApiEndpoint "Assets List Endpoint" "$BaseUrl/api/assets")

    # 5. Test Huggingface API Endpoints
    Write-Host "======== HUGGINGFACE API ENDPOINTS ========" -ForegroundColor Yellow
    $endpointsStatus["Huggingface API"] = (Test-ApiEndpoint "Huggingface Models Endpoint" "$BaseUrl/api/huggingface/models")

    # 6. Test Portfolio API Endpoints
    Write-Host "======== PORTFOLIO API ENDPOINTS ========" -ForegroundColor Yellow
    $endpointsStatus["Portfolio API"] = (
        (Test-ApiEndpoint "Portfolio List Endpoint" "$BaseUrl/api/portfolio") -and
        (Test-ApiEndpoint "Portfolio Holdings Endpoint" "$BaseUrl/api/portfolio/getHolding?address=0x123")
    )

    # Summary
    Write-Host "======== API ENDPOINT STATUS SUMMARY ========" -ForegroundColor Green
    foreach ($endpoint in $endpointsStatus.Keys) {
        $status = if ($endpointsStatus[$endpoint]) { "Working" } else { "Not Working" }
        $color = if ($endpointsStatus[$endpoint]) { "Green" } else { "Red" }
        Write-Host "$endpoint`: $status" -ForegroundColor $color
    }
}

# Function to deploy the full backend
function Deploy-BackendServer {
    param (
        [string]$Action
    )

    Write-Host "======================================================" -ForegroundColor Green
    Write-Host "Deploying Main Backend Server with ALL APIs" -ForegroundColor Green
    Write-Host "======================================================" -ForegroundColor Green

    # Prepare the remote script with proper Unix line endings
    Write-Host "Preparing remote script..." -ForegroundColor Cyan
    $remoteScript = @"
#!/bin/bash
set -e

echo "Setting up backend server..."
cd /home/ec2-user/paca-backend

# Install dependencies if needed
echo "Installing dependencies..."
npm install --production

# Stop existing services
echo "Stopping existing services..."
pm2 stop paca-backend || true
pm2 stop udf-api || true
pm2 stop combined-api || true

# Start the backend server with PM2
echo "Starting backend server with PM2..."
pm2 restart paca-backend || pm2 start dist/src/server.js --name paca-backend

# Display service status
pm2 status
"@

    # Replace Windows line endings with Unix line endings
    $remoteScript = $remoteScript -replace "`r`n", "`n"

    # Transfer and execute the script
    Write-Host "Transferring and executing remote script..." -ForegroundColor Cyan
    $tempScriptPath = [System.IO.Path]::GetTempFileName()
    [System.IO.File]::WriteAllText($tempScriptPath, $remoteScript, [System.Text.Encoding]::ASCII)
    
    # Copy script to remote server and execute
    scp -i "$SSH_KEY" $tempScriptPath "${SSH_USER}@$EC2_INSTANCE`:~/temp-deploy-script.sh"
    ssh -i "$SSH_KEY" "${SSH_USER}@$EC2_INSTANCE" "chmod +x ~/temp-deploy-script.sh && bash ~/temp-deploy-script.sh && rm ~/temp-deploy-script.sh"

    # Check if backend is working
    Write-Host "Testing backend endpoints..." -ForegroundColor Cyan
    
    # Use ssh to test endpoints remotely
    Write-Host "Testing UDF health endpoint..." -ForegroundColor Cyan
    $response = ssh -i "$SSH_KEY" "${SSH_USER}@$EC2_INSTANCE" "curl -s http://localhost:3001/api/udf/health"
    Write-Host $response -ForegroundColor White
    
    # Test tokens endpoint
    Write-Host "Testing tokens endpoint..." -ForegroundColor Cyan
    $response = ssh -i "$SSH_KEY" "${SSH_USER}@$EC2_INSTANCE" "curl -s http://localhost:3001/api/tokens"
    Write-Host $response -ForegroundColor White
    
    # Test auth status endpoint
    Write-Host "Testing auth status endpoint..." -ForegroundColor Cyan
    $response = ssh -i "$SSH_KEY" "${SSH_USER}@$EC2_INSTANCE" "curl -s http://localhost:3001/api/auth/status"
    Write-Host $response -ForegroundColor White
    
    # Test portfolio endpoint
    Write-Host "Testing portfolio endpoint..." -ForegroundColor Cyan
    $response = ssh -i "$SSH_KEY" "${SSH_USER}@$EC2_INSTANCE" "curl -s http://localhost:3001/api/portfolio"
    Write-Host $response -ForegroundColor White
    
    # Test huggingface models endpoint
    Write-Host "Testing Huggingface models endpoint..." -ForegroundColor Cyan
    $response = ssh -i "$SSH_KEY" "${SSH_USER}@$EC2_INSTANCE" "curl -s http://localhost:3001/api/huggingface/models"
    Write-Host $response -ForegroundColor White
    
    Write-Host "Backend server deployed successfully!" -ForegroundColor Green
    
    # Clean up
    Write-Host "Cleaning up temporary files..." -ForegroundColor Cyan
    Remove-Item -Path $tempScriptPath -Force
    
    Write-Host "Backend server deployed!" -ForegroundColor Green
}

# Function to deploy the simple server
function Deploy-SimpleServer {
    Write-Host "======================================================" -ForegroundColor Green
    Write-Host "Deploying Simple Test Server with ALL APIs" -ForegroundColor Green 
    Write-Host "======================================================" -ForegroundColor Green

    # 1. Read the simple server code
    $serverFile = "$PSScriptRoot/simple-udf-server.js"
    if (Test-Path $serverFile) {
        $serverCode = Get-Content -Path $serverFile -Raw
    }
    else {
        Write-Host "Error: Simple server file not found at $serverFile" -ForegroundColor Red
        exit 1
    }

    # 2. Create remote script for server setup
    $remoteScript = @'
#!/bin/bash
# Setup script for simple UDF server

echo "Setting up simple UDF server..."

# Create server file
cat > ~/simple-udf-server.js << 'EOF'
SERVER_CODE_PLACEHOLDER
EOF

echo "Installing dependencies..."
# Install dependencies if needed
npm list express >/dev/null 2>&1 || npm install express
npm list cors >/dev/null 2>&1 || npm install cors
npm list axios >/dev/null 2>&1 || npm install axios

echo "Stopping existing services..."
# Stop existing services
pm2 stop paca-backend 2>/dev/null || true
pm2 stop simple-backend 2>/dev/null || true
pm2 stop udf-api 2>/dev/null || true

echo "Starting simple server with PM2..."
# Start the server with PM2
pm2 start ~/simple-udf-server.js --name udf-api

# Check that it's running
sleep 2
pm2 status

echo "Testing local endpoints..."
# Test the local endpoints
echo "Testing UDF health endpoint..."
curl -s http://localhost:3001/api/udf/health

echo -e "\nTesting tokens endpoint..."
curl -s http://localhost:3001/api/tokens | head -20

echo -e "\nSimple UDF server deployed successfully!"
'@

    # Replace the placeholder with actual server code
    $remoteScript = $remoteScript.Replace("SERVER_CODE_PLACEHOLDER", $serverCode)

    # Use a temporary file with Unix-style line endings
    Write-Host "Preparing remote script..." -ForegroundColor Cyan
    $tempScriptPath = [System.IO.Path]::GetTempFileName()
    # Ensure Unix line endings (LF only)
    $remoteScript = $remoteScript -replace "`r`n", "`n"
    [System.IO.File]::WriteAllText($tempScriptPath, $remoteScript, [System.Text.Encoding]::ASCII)

    # Transfer and execute the script
    Write-Host "Transferring and executing remote script..." -ForegroundColor Cyan
    scp -i "$SSH_KEY" $tempScriptPath "${SSH_USER}@$EC2_INSTANCE`:~/setup-simple-server.sh"
    ssh -i "$SSH_KEY" "${SSH_USER}@$EC2_INSTANCE" "chmod +x ~/setup-simple-server.sh && bash ~/setup-simple-server.sh"
    
    # Clean up
    Write-Host "Cleaning up temporary files..." -ForegroundColor Cyan
    Remove-Item $tempScriptPath
    ssh -i "$SSH_KEY" "${SSH_USER}@$EC2_INSTANCE" "rm -f ~/setup-simple-server.sh"
    
    Write-Host "Simple server deployed!" -ForegroundColor Green
}

# Function to deploy the combined server with all APIs
function Deploy-CombinedServer {
    Write-Host "======================================================" -ForegroundColor Green
    Write-Host "Deploying Combined API Server with ALL APIs" -ForegroundColor Green 
    Write-Host "======================================================" -ForegroundColor Green

    # 1. Read the combined server code
    $serverFile = "$PSScriptRoot/combined-server.js"
    if (Test-Path $serverFile) {
        $serverCode = Get-Content -Path $serverFile -Raw
    }
    else {
        Write-Host "Error: Combined server file not found at $serverFile" -ForegroundColor Red
        exit 1
    }

    # 2. Create remote script for server setup
    $remoteScript = @'
#!/bin/bash
# Setup script for combined API server

echo "Setting up combined API server..."

# Create server file
cat > ~/combined-server.js << 'EOF'
SERVER_CODE_PLACEHOLDER
EOF

echo "Installing dependencies..."
# Install dependencies if needed
npm list express >/dev/null 2>&1 || npm install express
npm list cors >/dev/null 2>&1 || npm install cors
npm list axios >/dev/null 2>&1 || npm install axios

echo "Stopping existing services..."
# Stop existing services
pm2 stop paca-backend 2>/dev/null || true
pm2 stop simple-backend 2>/dev/null || true
pm2 stop udf-api 2>/dev/null || true
pm2 stop combined-api 2>/dev/null || true

echo "Starting combined server with PM2..."
# Start the server with PM2
pm2 start ~/combined-server.js --name combined-api

# Check that it's running
sleep 2
pm2 status

echo "Testing local endpoints..."
# Test key endpoints to verify the server is working
echo "Testing UDF health endpoint..."
curl -s http://localhost:3001/api/udf/health

echo -e "\nTesting tokens endpoint..."
curl -s http://localhost:3001/api/tokens | head -20

echo -e "\nTesting auth status endpoint..."
curl -s http://localhost:3001/api/auth/status

echo -e "\nTesting portfolio endpoint..."
curl -s http://localhost:3001/api/portfolio

echo -e "\nTesting Huggingface models endpoint..."
curl -s http://localhost:3001/api/huggingface/models | head -20

echo -e "\nCombined API server deployed successfully!"
'@

    # Replace the placeholder with actual server code
    $remoteScript = $remoteScript.Replace("SERVER_CODE_PLACEHOLDER", $serverCode)

    # Use a temporary file with Unix-style line endings
    Write-Host "Preparing remote script..." -ForegroundColor Cyan
    $tempScriptPath = [System.IO.Path]::GetTempFileName()
    # Ensure Unix line endings (LF only)
    $remoteScript = $remoteScript -replace "`r`n", "`n"
    [System.IO.File]::WriteAllText($tempScriptPath, $remoteScript, [System.Text.Encoding]::ASCII)

    # Transfer and execute the script
    Write-Host "Transferring and executing remote script..." -ForegroundColor Cyan
    scp -i "$SSH_KEY" $tempScriptPath "${SSH_USER}@$EC2_INSTANCE`:~/setup-combined-server.sh"
    ssh -i "$SSH_KEY" "${SSH_USER}@$EC2_INSTANCE" "chmod +x ~/setup-combined-server.sh && bash ~/setup-combined-server.sh"
    
    # Clean up
    Write-Host "Cleaning up temporary files..." -ForegroundColor Cyan
    Remove-Item $tempScriptPath
    ssh -i "$SSH_KEY" "${SSH_USER}@$EC2_INSTANCE" "rm -f ~/setup-combined-server.sh"
    
    Write-Host "Combined API server deployed!" -ForegroundColor Green
}

# Function to fix Nginx configuration
function Fix-NginxConfig {
    Write-Host "======================================================" -ForegroundColor Green
    Write-Host "Updating Nginx Configuration for ALL APIs" -ForegroundColor Green 
    Write-Host "======================================================" -ForegroundColor Green

    # Create remote script with Nginx configuration and application
    $remoteScript = @'
#!/bin/bash
# Script to update Nginx configuration

echo "Creating Nginx configuration..."
cat > ~/nginx.conf << 'EOF'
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
        listen       [::]:80;
        server_name  _;
        
        # Direct all traffic to our Node.js backend
        location / {
            proxy_pass http://localhost:3001;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
        }
    }
}
EOF

echo "Applying Nginx configuration..."
sudo cp ~/nginx.conf /etc/nginx/nginx.conf
sudo nginx -t
NGINX_STATUS=$?
if [ $NGINX_STATUS -eq 0 ]; then
    echo "Nginx configuration is valid. Restarting Nginx..."
    sudo systemctl restart nginx
    echo "Nginx restarted successfully!"
else
    echo "Error: Nginx configuration is invalid. Not restarting."
    exit 1
fi
'@

    # Use a temporary file with Unix-style line endings
    Write-Host "Preparing remote script..." -ForegroundColor Cyan
    $tempScriptPath = [System.IO.Path]::GetTempFileName()
    # Ensure Unix line endings (LF only)
    $remoteScript = $remoteScript -replace "`r`n", "`n"
    [System.IO.File]::WriteAllText($tempScriptPath, $remoteScript, [System.Text.Encoding]::ASCII)

    # Transfer and execute the script
    Write-Host "Transferring and executing remote script..." -ForegroundColor Cyan
    scp -i "$SSH_KEY" $tempScriptPath "${SSH_USER}@$EC2_INSTANCE`:~/update-nginx.sh"
    ssh -i "$SSH_KEY" "${SSH_USER}@$EC2_INSTANCE" "chmod +x ~/update-nginx.sh && bash ~/update-nginx.sh"
    
    # Clean up
    Write-Host "Cleaning up temporary files..." -ForegroundColor Cyan
    Remove-Item $tempScriptPath
    ssh -i "$SSH_KEY" "${SSH_USER}@$EC2_INSTANCE" "rm -f ~/update-nginx.sh ~/nginx.conf"
    
    Write-Host "Nginx configuration updated!" -ForegroundColor Green
}

# Main execution logic based on the action parameter
switch ($Action) {
    "deploy-backend" {
        Deploy-BackendServer
        Fix-NginxConfig
        Verify-AllApis
    }
    "deploy-combined" {
        Deploy-BackendServer
        Fix-NginxConfig
        Verify-AllApis
    }
    "deploy-simple" {
        Deploy-SimpleServer
        Fix-NginxConfig
        Verify-AllApis
    }
    "fix-nginx" {
        Fix-NginxConfig
        Verify-AllApis
    }
    "verify-apis" {
        Verify-AllApis
    }
    default {
        Write-Host "Invalid action specified. Valid actions are: deploy-backend, deploy-combined, deploy-simple, fix-nginx, verify-apis" -ForegroundColor Red
        exit 1
    }
}

Write-Host "Script execution completed!" -ForegroundColor Green 