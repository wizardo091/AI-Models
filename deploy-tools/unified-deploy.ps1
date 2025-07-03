###############################################################
# Unified Deployment and API Management Script
# This script consolidates the functionality of multiple scripts
# and applies all necessary fixes for HTTPS, API prefixes, and UDF
###############################################################

param (
    [Parameter()]
    [ValidateSet("deploy", "restart", "test")]
    [string]$Action = "deploy"
)

# Configure output encoding for better symbol display
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

# Configuration
$EC2_INSTANCE = "ec2-51-20-107-223.eu-north-1.compute.amazonaws.com"
$SSH_KEY = "backend.pem"
$SSH_USER = "ec2-user"
$BACKEND_PATH = "D:\paca-models\backend"
$SSH_PORT = 22
$SSH_OPTIONS = "-o ConnectTimeout=30 -o ServerAliveInterval=60 -o ServerAliveCountMax=3"

# Remote script for deployment
$remoteScript = @'
#!/bin/bash
echo "===== Starting Remote Deployment ====="
echo "Started at $(date)"

# Clean up old files with proper permission handling
echo "Cleaning up old files..."
# Stop PM2 processes first to release file handles
pm2 delete all || true
sleep 2

# Remove backend directory with sudo if needed
if [ -d ~/backend ]; then
    echo "Removing existing backend directory..."
    # Try normal removal first
    if rm -rf ~/backend; then
        echo "Backend directory removed successfully"
    else
        echo "Normal removal failed, trying with sudo..."
        sudo rm -rf ~/backend
    fi
fi

# Remove udf-server directory
if [ -d ~/udf-server ]; then
    rm -rf ~/udf-server
fi

# Create fresh directories
mkdir -p ~/backend ~/udf-server

# Extract new files
cd ~
unzip -o backend.zip -d backend/

# Setup UDF server
cd ~/udf-server
npm init -y
npm install express cors
cat > server.js << 'EOL'
const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());

app.get('/udf/history', (req, res) => {
    const { symbol, resolution, from, to } = req.query;
    res.json({
        s: "ok",
        t: [1609459200, 1609545600, 1609632000, 1609718400, 1609804800],
        c: [100, 101, 102, 103, 104],
        o: [99, 100, 101, 102, 103],
        h: [102, 103, 104, 105, 106],
        l: [98, 99, 100, 101, 102],
        v: [1000, 1100, 1200, 1300, 1400]
    });
});

app.get('/udf/config', (req, res) => {
    res.json({
        supported_resolutions: ["1D", "1W", "1M"],
        supports_time: true,
        supports_marks: false,
        supports_timescale_marks: false,
        supports_search: true,
        exchanges: [{ value: "", name: "All Exchanges", desc: "" }],
        symbols_types: [{ name: "All types", value: "" }]
    });
});

app.get('/udf/symbols', (req, res) => {
    const { symbol } = req.query;
    res.json({
        name: symbol,
        ticker: symbol,
        description: symbol,
        type: "crypto",
        session: "24x7",
        timezone: "UTC",
        minmov: 1,
        pricescale: 100,
        has_intraday: false,
        supported_resolutions: ["1D", "1W", "1M"],
        currency_code: "USD"
    });
});

app.listen(3002, () => console.log('UDF Server running on port 3002'));
EOL

# Install backend dependencies
cd ~/backend
echo "Installing dependencies..."
npm install
echo "Installing dev dependencies..."
npm install --save-dev typescript @types/node ts-node

echo "Building backend..."
# First try npm run build
if npm run build; then
    echo "Build successful using npm run build"
else
    echo "npm run build failed, trying direct tsc compilation..."
    # If that fails, try direct tsc compilation
    if npx tsc; then
        echo "Build successful using tsc"
    else
        echo "Build failed! Check the errors above"
        exit 1
    fi
fi

# Verify dist directory and server.js exist
if [ ! -d "dist" ] || [ ! -f "dist/server.js" ]; then
    echo "Error: dist/server.js not found after build!"
    echo "Contents of current directory:"
    ls -la
    echo "Contents of dist directory (if it exists):"
    [ -d "dist" ] && ls -la dist/
    exit 1
fi

echo "Build verification successful - dist/server.js exists"

# Create PM2 ecosystem file
cat > ecosystem.config.js << 'EOL'
module.exports = {
  apps: [{
    name: 'backend',
    script: 'dist/server.js',
    cwd: '/home/ec2-user/backend',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    error_file: '/home/ec2-user/backend/logs/err.log',
    out_file: '/home/ec2-user/backend/logs/out.log'
  }, {
    name: 'udf-server',
    script: 'server.js',
    cwd: '/home/ec2-user/udf-server',
    env: {
      PORT: 3002
    }
  }]
};
EOL

# Create logs directory with proper permissions
echo "Setting up logs directory..."
mkdir -p /home/ec2-user/backend/logs
chmod 755 /home/ec2-user/backend/logs
chown ec2-user:ec2-user /home/ec2-user/backend/logs

# Ensure PM2 can write to logs directory
echo "Ensuring PM2 can write to logs..."
# Create log files with proper permissions if they don't exist
touch /home/ec2-user/backend/logs/out.log
touch /home/ec2-user/backend/logs/err.log
chmod 644 /home/ec2-user/backend/logs/*.log
chown ec2-user:ec2-user /home/ec2-user/backend/logs/*.log

# Stop existing processes
echo "Stopping existing PM2 processes..."
pm2 delete all || true
sleep 2

# Check PM2 user and ensure it's running as ec2-user
echo "Checking PM2 configuration..."
if ! pm2 ping > /dev/null 2>&1; then
    echo "PM2 daemon not running, starting it..."
    pm2 start
    sleep 2
fi

# Start services with PM2
echo "Starting services with PM2..."
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Display running processes
echo "Running processes:"
pm2 list

# Verify backend is running
echo "Verifying backend service..."
sleep 5  # Give it a moment to start

# Show current directory and permissions
echo "Current directory: $(pwd)"
echo "Directory contents:"
ls -la
echo "Logs directory permissions:"
ls -la /home/ec2-user/backend/logs/

if pm2 show backend | grep -q "online"; then
    echo "Backend service is running"
    if [ -f "dist/server.js" ]; then
        echo "Backend server.js exists at: $(pwd)/dist/server.js"
    else
        echo "Warning: server.js not found in dist directory!"
        ls -la dist/
    fi
else
    echo "Error: Backend service failed to start!"
    echo "PM2 status:"
    pm2 list
    echo "PM2 logs:"
    pm2 logs backend --lines 20
    echo "PM2 error logs:"
    pm2 logs backend --err --lines 20
    exit 1
fi

echo "===== Remote Deployment Completed ====="
echo "Completed at $(date)"
'@ -replace "`r`n", "`n"

function Test-SSHKey {
    Write-Host "Validating SSH key..." -ForegroundColor Cyan
    $keyPath = Join-Path $PSScriptRoot $SSH_KEY
    Write-Host "  > Checking key at: $keyPath" -NoNewline
    
    if (-not (Test-Path $keyPath)) {
        Write-Host "`r  - SSH key file not found at: $keyPath" -ForegroundColor Red
        return $false
    }
    
    Write-Host "`r  + SSH key file found" -ForegroundColor Green
    return $true
}

function Test-SSHConnection {
    Write-Host "Testing SSH connection..." -ForegroundColor Cyan
    
    if (-not (Test-SSHKey)) {
        return $false
    }
    
    $keyPath = Join-Path $PSScriptRoot $SSH_KEY
    Write-Host "  > Using key file: $keyPath" -ForegroundColor Gray
    Write-Host "  > Connecting to: ${SSH_USER}@${EC2_INSTANCE}" -ForegroundColor Gray
    
    try {
        Write-Host "  > Attempting SSH connection..." -NoNewline
        $testResult = ssh -i "$keyPath" "${SSH_USER}@${EC2_INSTANCE}" "echo 'SSH connection successful'" 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "`r  + SSH connection test successful" -ForegroundColor Green
            return $true
        }
        else {
            Write-Host "`r  - SSH connection test failed" -ForegroundColor Red
            Write-Host "    Error: $testResult" -ForegroundColor Red
            return $false
        }
    }
    catch {
        Write-Host "`r  - SSH connection test failed with exception" -ForegroundColor Red
        Write-Host "    Error: $_" -ForegroundColor Red
        return $false
    }
}

function Format-PM2Table {
    param (
        [string]$output
    )
    
    $lines = $output -split "`n"
    $formatted = @()
    
    foreach ($line in $lines) {
        # Use PowerShell's -replace operator for string replacements
        $line = $line `
            -replace [char]0x250C, [char]0x2554 `  # ┌ -> ╔
        -replace [char]0x2510, [char]0x2557 `  # ┐ -> ╗
        -replace [char]0x2514, [char]0x255A `  # └ -> ╚
        -replace [char]0x2518, [char]0x255D `  # ┘ -> ╝
        -replace [char]0x251C, [char]0x2560 `  # ├ -> ╠
        -replace [char]0x2524, [char]0x2563 `  # ┤ -> ╣
        -replace [char]0x2500, [char]0x2550 `  # ─ -> ═
        -replace [char]0x2502, [char]0x2551    # │ -> ║
        $formatted += $line
    }
    
    return $formatted -join "`n"
}

function Deploy-Backend {
    Write-Host "Deploying backend..." -ForegroundColor Cyan
    
    # Test SSH connection first
    if (-not (Test-SSHConnection)) {
        throw "SSH connection test failed. Please check your network connection and EC2 instance status."
    }
    
    # Create a temporary directory for our files
    $tempDir = Join-Path $env:TEMP "backend-deploy"
    $archivePath = Join-Path $env:TEMP "backend-deploy.zip"
    
    # Clean up any existing temporary files
    Write-Host "Preparing deployment environment..." -ForegroundColor Cyan
    if (Test-Path $tempDir) {
        Write-Host "  > Cleaning up existing temporary directory..." -NoNewline
        Remove-Item -Path $tempDir -Recurse -Force -ErrorAction SilentlyContinue
        Write-Host "`r  + Cleaned up temporary directory" -ForegroundColor Green
    }
    if (Test-Path $archivePath) {
        Remove-Item -Path $archivePath -Force -ErrorAction SilentlyContinue
    }
    
    # Create a fresh temporary directory
    Write-Host "  > Creating temporary directory..." -NoNewline
    $tempDir = New-Item -ItemType Directory -Path $tempDir -Force
    Write-Host "`r  + Created temporary directory" -ForegroundColor Green
    
    try {
        # Copy only necessary files
        Write-Host "`nCopying project files..." -ForegroundColor Cyan
        $filesToCopy = @(
            @{ Path = "src"; Type = "dir" },
            @{ Path = "dist"; Type = "dir" },
            @{ Path = "package.json"; Type = "file" },
            @{ Path = "package-lock.json"; Type = "file" },
            @{ Path = "tsconfig.json"; Type = "file" },
            @{ Path = ".env"; Type = "file" }
        )

        # Create temp directory structure
        Write-Host "  > Creating directory structure..." -NoNewline
        New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
        Write-Host "`r  + Created directory structure" -ForegroundColor Green

        # Copy files with progress
        $current = 0
        $total = $filesToCopy.Count
        
        foreach ($item in $filesToCopy) {
            $current++
            $sourcePath = Join-Path $BACKEND_PATH $item.Path
            $targetPath = Join-Path $tempDir $item.Path
            $percentComplete = [math]::Round(($current / $total) * 100)
            
            Write-Host "  > Copying $($item.Path)... " -NoNewline
            Write-Progress -Activity "Copying Files" -Status "$percentComplete% Complete" -PercentComplete $percentComplete

            try {
                if ($item.Type -eq "dir") {
                    New-Item -ItemType Directory -Path $targetPath -Force | Out-Null
                    $output = robocopy $sourcePath $targetPath /E /XD "node_modules" ".git" "coverage" "logs" "test" /NFL /NDL /NJH /NJS /NC /NS 2>&1
                    if ($LASTEXITCODE -lt 8) {
                        Write-Host "`r  + Copied $($item.Path)" -ForegroundColor Green
                    }
                    else {
                        Write-Host "`r  ! Error copying $($item.Path)" -ForegroundColor Red
                        Write-Host "    $output" -ForegroundColor Red
                    }
                }
                else {
                    Copy-Item -Path $sourcePath -Destination $targetPath -Force
                    Write-Host "`r  + Copied $($item.Path)" -ForegroundColor Green
                }
            }
            catch {
                Write-Host "`r  ! Error copying $($item.Path): $_" -ForegroundColor Red
            }
        }
        
        Write-Progress -Activity "Copying Files" -Completed
        Write-Host "  + Completed file copy process" -ForegroundColor Green

        # Create deployment archive
        Write-Host "`nCreating deployment archive..." -ForegroundColor Cyan
        try {
            Push-Location $tempDir
            Compress-Archive -Path "*" -DestinationPath $archivePath -Force
            Pop-Location
            
            $archiveSize = (Get-Item $archivePath).Length
            Write-Host "  + Created archive ($('{0:N2}' -f ($archiveSize / 1MB)) MB)" -ForegroundColor Green
        }
        catch {
            Write-Host "  ! Failed to create archive: $_" -ForegroundColor Red
            throw
        }

        # Upload archive to server
        Write-Host "`nUploading archive to server..." -ForegroundColor Cyan
        $keyPath = Join-Path $PSScriptRoot $SSH_KEY
        scp -i "$keyPath" $archivePath "${SSH_USER}@${EC2_INSTANCE}:~/backend.zip"
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to upload archive to server"
        }
        Write-Host "  + Uploaded archive successfully" -ForegroundColor Green

        # Execute remote deployment script
        Write-Host "`nExecuting remote deployment script..." -ForegroundColor Cyan
        $scriptResult = $remoteScript | ssh -i "$keyPath" "${SSH_USER}@${EC2_INSTANCE}" "bash -s"
        Write-Host $scriptResult

        if ($LASTEXITCODE -ne 0) {
            Write-Host "Deployment failed with exit code $LASTEXITCODE" -ForegroundColor Red
            Write-Host "Error output:" -ForegroundColor Red
            Write-Host $scriptResult -ForegroundColor Red
            throw "Deployment failed"
        }

        # Upload Nginx config
        Write-Host "  > Uploading Nginx configuration..." -NoNewline
        
        # Upload and execute the Nginx update script
        $nginxScript = Get-Content (Join-Path $PSScriptRoot "update-nginx.sh") -Raw
        $nginxScript | ssh -i "$keyPath" "${SSH_USER}@${EC2_INSTANCE}" "cat > ~/update-nginx.sh"
        ssh -i "$keyPath" "${SSH_USER}@${EC2_INSTANCE}" "chmod +x ~/update-nginx.sh && sudo ~/update-nginx.sh"
        
        Write-Host "`r  + Uploaded and applied Nginx configuration" -ForegroundColor Green

        # Test and reload Nginx
        Write-Host "  > Testing Nginx configuration..." -NoNewline
        $testResult = ssh -i "$keyPath" "${SSH_USER}@${EC2_INSTANCE}" "sudo nginx -t 2>&1"
        if ($LASTEXITCODE -ne 0) {
            Write-Host "`r  - Nginx configuration test failed" -ForegroundColor Red
            Write-Host "    Error: $testResult" -ForegroundColor Red
            throw "Nginx configuration test failed"
        }
        Write-Host "`r  + Nginx configuration test passed" -ForegroundColor Green

        Write-Host "  > Reloading Nginx..." -NoNewline
        $reloadResult = ssh -i "$keyPath" "${SSH_USER}@${EC2_INSTANCE}" "sudo systemctl reload nginx 2>&1"
        if ($LASTEXITCODE -ne 0) {
            Write-Host "`r  - Failed to reload Nginx" -ForegroundColor Red
            Write-Host "    Error: $reloadResult" -ForegroundColor Red
            throw "Failed to reload Nginx"
        }
        Write-Host "`r  + Nginx reloaded successfully" -ForegroundColor Green

        Write-Host "Deployment completed successfully" -ForegroundColor Green
    }
    finally {
        # Clean up local temporary files
        Remove-Item -Path $tempDir -Recurse -Force -ErrorAction SilentlyContinue
        Remove-Item -Path $archivePath -Force -ErrorAction SilentlyContinue
    }
}

function Restart-Backend {
    Write-Host "Restarting backend services..." -ForegroundColor Cyan

    $restartScript = @'
#!/bin/bash
echo "===== Restarting Backend Services ====="
echo "Started at $(date)"

# Stop existing processes
echo "Stopping existing Node.js processes..."
sudo pkill -f node || true
sleep 2

# Make sure MongoDB is running
echo "Checking MongoDB status..."
if sudo systemctl status mongod &>/dev/null; then
    echo "MongoDB is running as a service"
else
    echo "MongoDB is not running as a service, starting manually..."
    sudo mongod --fork --logpath /var/log/mongodb/mongod.log || true
    sleep 3
    if pgrep -x "mongod" > /dev/null; then
        echo "MongoDB started successfully"
    else
        echo "Failed to start MongoDB, check system logs"
    fi
fi

# Start UDF server
echo "Starting UDF server..."
cd ~/udf-server
sudo -E nohup node server.js > ~/udf-server.log 2>&1 &
sleep 2

# Start main backend
echo "Starting main backend..."
cd ~/backend
sudo NODE_ENV=production nohup node dist/server.js > ~/backend.log 2>&1 &
sleep 3

# Restart Nginx
echo "Restarting Nginx..."
sudo systemctl restart nginx

echo "===== Restart Completed ====="
echo "Completed at $(date)"
echo "UDF Server running on port 3002"
echo "Main Backend running on port 3001"

# Show running processes
echo "Running Node.js processes:"
ps aux | grep node | grep -v grep
'@

    # Convert CRLF to LF
    $restartScript = $restartScript -replace "`r`n", "`n"
    $tempScriptPath = "$env:TEMP\restart.sh"
    [System.IO.File]::WriteAllText($tempScriptPath, $restartScript, [System.Text.UTF8Encoding]::new($false))

    # Upload and execute
    scp -i "$SSH_KEY" $tempScriptPath "${SSH_USER}@${EC2_INSTANCE}:${tempScriptPath}"
    ssh -i "$SSH_KEY" "${SSH_USER}@${EC2_INSTANCE}" "chmod +x ${tempScriptPath} && ${tempScriptPath}"

    # Clean up
    Remove-Item -Path $tempScriptPath -Force -ErrorAction SilentlyContinue

    Write-Host "Backend services restarted successfully!" -ForegroundColor Green
}

function Test-Backend {
    Write-Host "Testing backend endpoints..." -ForegroundColor Cyan

    $testScript = @'
#!/bin/bash
echo "===== Testing Backend Endpoints ====="
echo "Started at $(date)"

# Test UDF endpoints
echo "Testing UDF endpoints:"
echo "UDF history: "
curl -s "http://localhost/udf/history?symbol=MISTRAL&resolution=D&from=1609459200&to=1614556800" | head -c 200
echo -e "\n"

echo "UDF config: "
curl -s "http://localhost/udf/config" | head -c 200
echo -e "\n"

echo "UDF symbols: "
curl -s "http://localhost/udf/symbols?symbol=MISTRAL" | head -c 200
echo -e "\n"

# Test API endpoints
echo "Testing API endpoints:"
echo "Health: "
curl -s "http://localhost/health" | head -c 200
echo -e "\n"

echo "Assets (with /api prefix): "
curl -s "http://localhost/api/assets" | head -c 200
echo -e "\n"

echo "Assets (direct access): "
curl -sL "http://localhost/assets" | head -c 200
echo -e "\n"

echo "Tokens: "
curl -s "http://localhost/api/tokens" | head -c 200
echo -e "\n"

echo "Portfolio: "
curl -s "http://localhost/api/portfolio" | head -c 200
echo -e "\n"

# Check running processes
echo "Running Node.js processes:"
ps aux | grep node | grep -v grep

echo "===== Test Completed ====="
echo "Completed at $(date)"
'@

    # Convert CRLF to LF
    $testScript = $testScript -replace "`r`n", "`n"
    $tempScriptPath = "$env:TEMP\test.sh"
    [System.IO.File]::WriteAllText($tempScriptPath, $testScript, [System.Text.UTF8Encoding]::new($false))

    # Upload and execute
    scp -i "$SSH_KEY" $tempScriptPath "${SSH_USER}@${EC2_INSTANCE}:${tempScriptPath}"
    $result = ssh -i "$SSH_KEY" "${SSH_USER}@${EC2_INSTANCE}" "chmod +x ${tempScriptPath} && ${tempScriptPath}"

    # Display results
    Write-Host "Test Results:" -ForegroundColor Yellow
    Write-Host $result

    # Clean up
    Remove-Item -Path $tempScriptPath -Force -ErrorAction SilentlyContinue

    Write-Host "Backend testing completed!" -ForegroundColor Green
    
    # Test from local machine to Cloudflare
    Write-Host "`nTesting endpoints through Cloudflare:" -ForegroundColor Yellow
    
    try {
        Write-Host "UDF endpoint:" -ForegroundColor Cyan
        $response = Invoke-WebRequest -Uri "https://backend.alpacanetwork.ai/udf/history?symbol=MISTRAL&resolution=D&from=1609459200&to=1614556800" -UseBasicParsing -ErrorAction Stop
        Write-Host "Status: $($response.StatusCode)" -ForegroundColor Green
        $response.Content.Substring(0, [Math]::Min(100, $response.Content.Length))
    }
    catch {
        Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    }
    
    try {
        Write-Host "API tokens endpoint with /api prefix:" -ForegroundColor Cyan
        $response = Invoke-WebRequest -Uri "https://backend.alpacanetwork.ai/api/tokens" -UseBasicParsing -ErrorAction Stop
        Write-Host "Status: $($response.StatusCode)" -ForegroundColor Green
    }
    catch {
        Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    }
    
    try {
        Write-Host "Assets endpoint (direct access):" -ForegroundColor Cyan
        $response = Invoke-WebRequest -Uri "https://backend.alpacanetwork.ai/assets" -UseBasicParsing -ErrorAction Stop
        Write-Host "Status: $($response.StatusCode)" -ForegroundColor Green
    }
    catch {
        Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    }
    
    try {
        Write-Host "Health endpoint:" -ForegroundColor Cyan
        $response = Invoke-WebRequest -Uri "https://backend.alpacanetwork.ai/health" -UseBasicParsing -ErrorAction Stop
        Write-Host "Status: $($response.StatusCode)" -ForegroundColor Green
        $response.Content
    }
    catch {
        Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Main execution based on action parameter
Write-Host "===== Unified Deployment and API Management Script =====" -ForegroundColor Cyan

switch ($Action) {
    "deploy" {
        Deploy-Backend
    }
    "restart" {
        Restart-Backend
    }
    "test" {
        Test-Backend
    }
}

Write-Host "===== Script Execution Completed =====" -ForegroundColor Cyan

# Create logs directory
New-Item -ItemType Directory -Path "logs" -Force | Out-Null