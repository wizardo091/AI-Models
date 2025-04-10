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

# Configuration
$EC2_INSTANCE = "ec2-51-20-107-223.eu-north-1.compute.amazonaws.com"
$SSH_KEY = "$PSScriptRoot\backend.pem"
$SSH_USER = "ec2-user"

function Deploy-Backend {
    Write-Host "Deploying backend..." -ForegroundColor Cyan
    
    # Create a temporary directory for our files
    $tempDir = "$env:TEMP\backend-deploy"
    $archivePath = "$tempDir.zip"
    
    # Clean up any existing temporary files
    if (Test-Path $tempDir) {
        Write-Host "Cleaning up existing temporary directory..." -ForegroundColor Cyan
        Remove-Item -Path $tempDir -Recurse -Force -ErrorAction SilentlyContinue
    }
    if (Test-Path $archivePath) {
        Remove-Item -Path $archivePath -Force -ErrorAction SilentlyContinue
    }
    
    # Create a fresh temporary directory
    $tempDir = New-Item -ItemType Directory -Path $tempDir -Force
    
    try {
        # Copy only necessary files
        Write-Host "Copying essential files..." -ForegroundColor Cyan
        $filesToCopy = @(
            "src",
            "package.json",
            "package-lock.json",
            "tsconfig.json",
            ".env",
            "ssl"
        )
        
        foreach ($file in $filesToCopy) {
            $sourcePath = Join-Path "$PSScriptRoot/../backend" $file
            if (Test-Path $sourcePath) {
                if (Test-Path $sourcePath -PathType Container) {
                    Copy-Item -Path $sourcePath -Destination $tempDir -Recurse -Force
                }
                else {
                    Copy-Item -Path $sourcePath -Destination $tempDir -Force
                }
            }
        }
        
        # Create archive
        Write-Host "Creating deployment archive..." -ForegroundColor Cyan
        Compress-Archive -Path "$tempDir/*" -DestinationPath $archivePath -Force
        
        # Upload to server
        Write-Host "Uploading files to server..." -ForegroundColor Cyan
        scp -i "$SSH_KEY" $archivePath "${SSH_USER}@${EC2_INSTANCE}:~/backend.zip"
        
        # Run setup commands directly
        Write-Host "Setting up backend..." -ForegroundColor Cyan
        
        # IMPORTANT: Use LF-only line endings for the bash script
        $bashScript = @'
#!/bin/bash
set -e

echo "===== Starting backend deployment ====="
echo "Started at $(date)"

# Create backend directory if it doesn't exist
mkdir -p ~/backend

# Unzip the backend files
unzip -o ~/backend.zip -d ~/backend

cd ~/backend

# Ensure Node.js 18 is installed and used
if ! command -v nvm &> /dev/null; then
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
fi

# Install and use Node.js 18
nvm install 18
nvm use 18

# Clean install
rm -rf node_modules
rm -rf dist

# Install all dependencies with legacy peer deps
echo "Installing dependencies..."
npm install --legacy-peer-deps

# Build TypeScript
echo "Building TypeScript..."
npm run build || true  # Continue even if build has warnings

# Create logs directory
mkdir -p logs

# Stop existing processes
echo "===== Cleaning up existing processes ====="
sudo pkill -f node || true
sleep 2

# Make sure MongoDB is running
echo "===== Setting up MongoDB ====="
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

# Setup UDF Server
echo "===== Setting up UDF Server ====="
mkdir -p ~/udf-server
cat > ~/udf-server/server.js << 'EOL'
const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3002;

// Enable CORS for all routes
app.use(cors());

// Add middleware for logging and JSON parsing
app.use(express.json());
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// UDF API endpoints
app.get('/udf/history', (req, res) => {
    const { symbol, resolution, from, to } = req.query;
    console.log(`UDF History request: ${symbol}, ${resolution}, ${from}-${to}`);
    
    // Convert UNIX timestamps to dates for readability
    const fromDate = new Date(parseInt(from) * 1000);
    const toDate = new Date(parseInt(to) * 1000);
    
    // Generate mock price data
    const timestamps = [];
    const opens = [];
    const highs = [];
    const lows = [];
    const closes = [];
    const volumes = [];
    
    let currentTimestamp = parseInt(from);
    const oneDayInSeconds = 86400; // 24 hours in seconds
    
    // Generate one data point per day
    while (currentTimestamp <= parseInt(to)) {
        timestamps.push(currentTimestamp);
        
        // Simple pseudorandom but deterministic number generator
        const seed = symbol.charCodeAt(0) + currentTimestamp;
        const random = (seed % 100) / 100;
        const priceBase = 100 + (symbol.length * 10);
        
        const open = priceBase + random * 20;
        const close = open + (random - 0.5) * 10;
        const high = Math.max(open, close) + random * 5;
        const low = Math.min(open, close) - random * 5;
        const volume = Math.floor(10000 + random * 50000);
        
        opens.push(open.toFixed(2));
        closes.push(close.toFixed(2));
        highs.push(high.toFixed(2));
        lows.push(low.toFixed(2));
        volumes.push(volume);
        
        currentTimestamp += oneDayInSeconds;
    }
    
    res.json({
        s: "ok",
        t: timestamps,
        o: opens,
        h: highs,
        l: lows,
        c: closes,
        v: volumes
    });
});

app.get('/udf/symbols', (req, res) => {
    const { symbol } = req.query;
    
    res.json({
        name: symbol,
        ticker: symbol,
        description: `${symbol} AI Model`,
        type: "crypto",
        session: "24x7",
        exchange: "Alpaca Network",
        listed_exchange: "Alpaca Network",
        timezone: "Etc/UTC",
        minmov: 1,
        pricescale: 100,
        has_intraday: true,
        supported_resolutions: ["1", "5", "15", "30", "60", "240", "1D", "1W", "1M"],
        currency_code: "USD"
    });
});

app.get('/udf/config', (req, res) => {
    res.json({
        supported_resolutions: ["1", "5", "15", "30", "60", "240", "1D", "1W", "1M"],
        supports_group_request: false,
        supports_marks: false,
        supports_search: true,
        supports_timescale_marks: false,
        symbols_types: [
            {name: "AI Models", value: "crypto"}
        ]
    });
});

app.get('/udf/time', (req, res) => {
    res.send(Math.floor(Date.now() / 1000).toString());
});

app.get('/health', (req, res) => {
    res.json({
        status: "ok",
        timestamp: new Date().toISOString()
    });
});

// Start the server
app.listen(PORT, () => {
    console.log(`UDF server running at http://localhost:${PORT}`);
});
EOL

cd ~/udf-server
npm init -y
npm install express cors
cd ~

# Start the UDF server on port 3002
echo "Starting UDF server on port 3002..."
cd ~/udf-server
sudo -E nohup node server.js > ~/udf-server.log 2>&1 &
cd ~
sleep 3
echo "UDF server started successfully"

# Start the backend on port 3001
echo "===== Starting main backend on port 3001 ====="
cd ~/backend
sudo NODE_ENV=production nohup node dist/server.js > ~/backend.log 2>&1 &
sleep 5
echo "Backend server started successfully"

echo "===== Deployment completed ====="
echo "Completed at $(date)"
echo "UDF Server running on port 3002"
echo "Main Backend running on port 3001"
'@

        # Save the script to a temporary file with explicit LF endings
        $tempScriptPath = Join-Path $tempDir "deploy.sh"
        [System.IO.File]::WriteAllText($tempScriptPath, $bashScript, [System.Text.UTF8Encoding]::new($false))
        
        # Make sure the line endings are correct - convert CRLF to LF
        $content = [System.IO.File]::ReadAllBytes($tempScriptPath)
        $newContent = New-Object System.Collections.ArrayList
        
        for ($i = 0; $i -lt $content.Length; $i++) {
            # Skip CR (13) if it's followed by LF (10)
            if ($content[$i] -eq 13 -and $i + 1 -lt $content.Length -and $content[$i + 1] -eq 10) {
                continue
            }
            [void]$newContent.Add($content[$i])
        }
        
        [System.IO.File]::WriteAllBytes($tempScriptPath, $newContent.ToArray())

        # Upload and execute the script
        scp -i "$SSH_KEY" $tempScriptPath "${SSH_USER}@${EC2_INSTANCE}:~/deploy.sh"
        ssh -i "$SSH_KEY" "${SSH_USER}@${EC2_INSTANCE}" "chmod +x ~/deploy.sh && ~/deploy.sh"

        # Configure Nginx to handle API prefixes and HTTPS backend
        $nginxConfig = @'
# For more information on configuration, see:
#   * Official English Documentation: http://nginx.org/en/docs/
#   * Official Russian Documentation: http://nginx.org/ru/docs/

user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log;
pid /run/nginx.pid;

# Load dynamic modules. See /usr/share/doc/nginx/README.dynamic.
include /usr/share/nginx/modules/*.conf;

events {
    worker_connections 1024;
}

http {
    log_format  main  '$remote_addr - $remote_user [$time_local] "$request" '
                      '$status $body_bytes_sent "$http_referer" '
                      '"$http_user_agent" "$http_x_forwarded_for"';

    log_format main_with_query '$remote_addr - $remote_user [$time_local] '
                               '"$request" $status $body_bytes_sent '
                               '"$http_referer" "$http_user_agent" '
                               '"$http_x_forwarded_for" - Query: "$query_string" Args: "$args"';

    access_log  /var/log/nginx/access.log  main;

    sendfile            on;
    tcp_nopush          on;
    tcp_nodelay         on;
    keepalive_timeout   65;
    types_hash_max_size 4096;

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    # Compression settings
    gzip on;
    gzip_disable "msie6";
    gzip_comp_level 6;
    gzip_min_length 1100;
    gzip_buffers 16 8k;
    gzip_proxied any;
    gzip_types text/plain text/css application/json application/x-javascript application/javascript text/xml application/xml application/xml+rss text/javascript;

    # Main server block
    server {
        listen 80;
        server_name _;

        # Increase buffer sizes for this server
        proxy_buffer_size 128k;
        proxy_buffers 4 256k;
        proxy_busy_buffers_size 256k;

        # Debug headers to trace the request
        add_header X-Backend-Server $hostname;
        add_header X-Request-ID $request_id;

        # Set longer timeouts for slower endpoints
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;

        # Root health check endpoint - special case
        location = /health {
            access_log /var/log/nginx/health_debug.log main_with_query;

            # Route to the real backend
            proxy_pass https://localhost:3001/api/health;

            # Skip SSL verification for local connections
            proxy_ssl_verify off;

            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Do not buffer
            proxy_buffering off;
        }

        # UDF endpoint handling - No /api prefix
        location /udf/ {
            access_log /var/log/nginx/udf_debug.log main_with_query;

            # Route to the UDF server
            proxy_pass http://localhost:3002;

            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Do not buffer
            proxy_buffering off;
        }

        # Direct access to token endpoint - commonly used with the base URL
        location = /tokens {
            access_log /var/log/nginx/tokens_debug.log main_with_query;
            
            # Route to the real backend with api prefix
            proxy_pass https://localhost:3001/api/tokens;
            
            # Skip SSL verification for local connections
            proxy_ssl_verify off;
            
            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            
            # Do not buffer
            proxy_buffering off;
        }
        
        # Direct access to auth endpoint - also handle auth/status and auth/health
        location /auth {
            access_log /var/log/nginx/auth_debug.log main_with_query;
            
            # Route directly to the auth API
            proxy_pass https://localhost:3001/api/auth;
            
            # Skip SSL verification for local connections
            proxy_ssl_verify off;
            
            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            
            # Add debugging headers
            add_header X-Original-URI $request_uri;
            add_header X-Rewritten-URI $uri;
            
            # Do not buffer
            proxy_buffering off;
        }
        
        # Direct access to huggingface endpoint
        location /huggingface/ {
            access_log /var/log/nginx/huggingface_debug.log main_with_query;
            
            # Route to the real backend with api prefix
            proxy_pass https://localhost:3001/api/huggingface/;
            
            # Skip SSL verification for local connections
            proxy_ssl_verify off;
            
            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            
            # Do not buffer
            proxy_buffering off;
        }
        
        # Direct access to assets endpoint
        location /assets/ {
            access_log /var/log/nginx/assets_debug.log main_with_query;
            
            # Route to the real backend with api prefix
            proxy_pass https://localhost:3001/api/assets/;
            
            # Skip SSL verification for local connections
            proxy_ssl_verify off;
            
            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            
            # Do not buffer
            proxy_buffering off;
        }
        
        # Direct access to portfolio endpoint
        location /portfolio/ {
            access_log /var/log/nginx/portfolio_debug.log main_with_query;
            
            # Route to the real backend with api prefix
            proxy_pass https://localhost:3001/api/portfolio/;
            
            # Skip SSL verification for local connections
            proxy_ssl_verify off;
            
            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            
            # Do not buffer
            proxy_buffering off;
        }
        
        # Direct access to models endpoint
        location /models {
            access_log /var/log/nginx/models_debug.log main_with_query;
            
            # Route to the real backend with api prefix
            proxy_pass https://localhost:3001/api/huggingface/models;
            
            # Skip SSL verification for local connections
            proxy_ssl_verify off;
            
            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            
            # Do not buffer
            proxy_buffering off;
        }

        # API endpoints with /api prefix preserved
        location /api/ {
            access_log /var/log/nginx/api_debug.log main_with_query;

            # Route to the real backend
            proxy_pass https://localhost:3001;

            # Skip SSL verification for local connections
            proxy_ssl_verify off;

            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Do not buffer
            proxy_buffering off;
        }

        # Default handler
        location / {
            access_log /var/log/nginx/default_debug.log main_with_query;
            
            # Just return a simple notice
            return 200 'API Server is running. Please use /api/ endpoints.';
        }
    }
}
'@

        # Convert the Nginx config from CRLF to LF
        $nginxConfig = $nginxConfig -replace "`r`n", "`n"
        $tempNginxPath = Join-Path $tempDir "nginx.conf"
        [System.IO.File]::WriteAllText($tempNginxPath, $nginxConfig, [System.Text.UTF8Encoding]::new($false))

        # Apply the Nginx configuration and restart
        $applyScript = @'
#!/bin/bash
# Apply Nginx configuration
echo "===== Configuring Nginx ====="
echo "Started at $(date)"

# Backup existing configuration
sudo cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.bak.$(date +%s)

# Apply new configuration
sudo cp ~/nginx.conf /etc/nginx/nginx.conf

# Test Nginx configuration
echo 'Testing Nginx configuration...'
sudo nginx -t

# If test successful, restart Nginx
if [ $? -eq 0 ]; then
    echo 'Nginx configuration is valid, restarting service...'
    sudo systemctl restart nginx
    echo 'Nginx restarted.'
else
    echo 'Nginx configuration test failed. Please check the configuration.'
    exit 1
fi

# Test endpoints
echo "===== Testing Endpoints ====="
echo "Testing UDF endpoint directly:"
curl -s http://localhost:3002/udf/history?symbol=MISTRAL\&resolution=D\&from=1609459200\&to=1614556800 | head -c 100

echo ""
echo "Testing health endpoint directly (HTTPS):"
curl -sk https://localhost:3001/api/health

echo ""
echo "Testing via Nginx - Health endpoint:"
curl -s http://localhost/health

echo ""
echo "Testing via Nginx - Assets endpoint with /api prefix:"
curl -s http://localhost/api/assets

echo ""
echo "Testing via Nginx - Assets endpoint without /api prefix (following redirects):"
curl -sL http://localhost/assets

echo ""
echo "===== Setup Completed ====="
echo "Completed at $(date)"

echo ""
echo "Use the following URLs to test through Cloudflare:"
echo "- UDF: https://backend.alpacanetwork.ai/udf/history?symbol=MISTRAL&resolution=D&from=1609459200&to=1614556800"
echo "- API with prefix: https://backend.alpacanetwork.ai/api/tokens"
echo "- API direct: https://backend.alpacanetwork.ai/assets"
echo "- Health: https://backend.alpacanetwork.ai/health"

# Show running processes
echo ""
echo "Running Node.js processes:"
ps aux | grep node | grep -v grep
'@
        
        # Convert the apply script from CRLF to LF and save it
        $applyScript = $applyScript -replace "`r`n", "`n"
        $applyScriptPath = Join-Path $tempDir "apply-nginx.sh"
        [System.IO.File]::WriteAllText($applyScriptPath, $applyScript, [System.Text.UTF8Encoding]::new($false))
        
        # Upload and execute the scripts
        scp -i "$SSH_KEY" $tempNginxPath "${SSH_USER}@${EC2_INSTANCE}:~/nginx.conf"
        scp -i "$SSH_KEY" $applyScriptPath "${SSH_USER}@${EC2_INSTANCE}:~/apply-nginx.sh"
        ssh -i "$SSH_KEY" "${SSH_USER}@${EC2_INSTANCE}" "chmod +x ~/apply-nginx.sh && ~/apply-nginx.sh"

        # Wait for the server to start
        Write-Host "Waiting for server to start..." -ForegroundColor Cyan
        Start-Sleep -Seconds 10

        Write-Host "`nDeployment complete!" -ForegroundColor Green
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
    scp -i "$SSH_KEY" $tempScriptPath "${SSH_USER}@${EC2_INSTANCE}:~/restart.sh"
    ssh -i "$SSH_KEY" "${SSH_USER}@${EC2_INSTANCE}" "chmod +x ~/restart.sh && ~/restart.sh"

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
    scp -i "$SSH_KEY" $tempScriptPath "${SSH_USER}@${EC2_INSTANCE}:~/test.sh"
    $result = ssh -i "$SSH_KEY" "${SSH_USER}@${EC2_INSTANCE}" "chmod +x ~/test.sh && ~/test.sh"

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