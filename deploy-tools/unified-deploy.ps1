###############################################################
# Unified Deployment and API Management Script
# This script consolidates the functionality of multiple scripts
###############################################################

param (
    [Parameter()]
    [ValidateSet("deploy")]
    [string]$Action = "deploy"
)

# Configuration
$EC2_INSTANCE = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$SSH_KEY = "$PSScriptRoot\backend.pem"
$SSH_USER = "ec2-user"

function Deploy-Backend {
    Write-Host "Deploying backend..." -ForegroundColor Cyan
    
    # Create a temporary directory for our files
    $tempDir = New-Item -ItemType Directory -Path "$env:TEMP\backend-deploy" -Force
    
    try {
        # Copy only necessary files
        Write-Host "Copying essential files..." -ForegroundColor Cyan
        $filesToCopy = @(
            "src",
            "package.json",
            "package-lock.json",
            "tsconfig.json",
            ".env"
        )
        
        foreach ($file in $filesToCopy) {
            $sourcePath = Join-Path "$PSScriptRoot/../backend" $file
            if (Test-Path $sourcePath) {
                if (Test-Path $sourcePath -PathType Container) {
                    Copy-Item -Path $sourcePath -Destination $tempDir -Recurse
                }
                else {
                    Copy-Item -Path $sourcePath -Destination $tempDir
                }
            }
        }
        
        # Create archive
        Write-Host "Creating deployment archive..." -ForegroundColor Cyan
        $archivePath = "$tempDir.zip"
        Compress-Archive -Path "$tempDir/*" -DestinationPath $archivePath -Force
        
        # Upload to server
        Write-Host "Uploading files to server..." -ForegroundColor Cyan
        scp -i "$SSH_KEY" $archivePath "${SSH_USER}@${EC2_INSTANCE}:~/backend.zip"
        
        # Run setup commands directly
        Write-Host "Setting up backend..." -ForegroundColor Cyan
        $bashScript = @'
#!/bin/bash
set -e

cd ~/backend

# Clean install
rm -rf node_modules
rm -rf dist

# Install all dependencies with legacy peer deps
npm install --legacy-peer-deps

# Build TypeScript
echo "Building TypeScript..."
npm run build || true  # Continue even if build has warnings

# Start the application with PM2
echo "Starting application..."
pm2 delete all || true
pm2 start dist/server.js --name backend \
    --max-memory-restart 1G \
    --node-args="--max-old-space-size=1024" \
    --log ~/backend/logs/pm2.log \
    --time \
    --no-daemon

# Save PM2 configuration
pm2 save

# Setup PM2 to start on system boot
pm2 startup | tail -n 1 | bash
'@

        # Convert Windows line endings to Unix
        $bashScript = $bashScript -replace "`r`n", "`n"

        # Save the script to a temporary file
        $tempScriptPath = Join-Path $tempDir "deploy.sh"
        [System.IO.File]::WriteAllText($tempScriptPath, $bashScript, [System.Text.UTF8Encoding]::new($false))

        # Upload and execute the script
        scp -i "$SSH_KEY" $tempScriptPath "${SSH_USER}@${EC2_INSTANCE}:~/deploy.sh"
        ssh -i "$SSH_KEY" "${SSH_USER}@${EC2_INSTANCE}" "chmod +x ~/deploy.sh && ~/deploy.sh"

        # Configure Nginx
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

    log_format debug_log '$remote_addr - $remote_user [$time_local] '
                        '"$request" $status $body_bytes_sent '
                        '"$http_referer" "$http_user_agent" '
                        '$request_time $upstream_response_time';

    access_log  /var/log/nginx/access.log  main;

    sendfile            on;
    tcp_nopush          on;
    tcp_nodelay         on;
    keepalive_timeout   65;
    types_hash_max_size 4096;

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    # Cache configuration
    proxy_cache_path /tmp/nginx_cache levels=1:2 keys_zone=my_cache:10m max_size=10g inactive=60m use_temp_path=off;

    server {
        listen 80;
        server_name _;

        # Enable debug logging
        error_log /var/log/nginx/error.log debug;
        access_log /var/log/nginx/api-debug.log debug_log;

        # Direct all traffic to our Node.js backend
        location / {
            proxy_pass http://localhost:3001/api/;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
            proxy_read_timeout 300s;
            proxy_connect_timeout 300s;
        }

        # Specific route for UDF API
        location /udf/ {
            access_log /var/log/nginx/api-debug.log debug_log;
            proxy_pass http://localhost:3001/api/udf/;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_read_timeout 300s;
            proxy_connect_timeout 300s;
        }

        # Specific route for API endpoints
        location /api/ {
            proxy_pass http://localhost:3001/api/;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_cache_bypass $http_upgrade;
            proxy_read_timeout 300s;
            proxy_connect_timeout 300s;
        }

        # Specific route for Auth API
        location /api/auth/ {
            proxy_pass http://localhost:3001/api/auth/;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_cache_bypass $http_upgrade;
        }

        # Specific route for Huggingface API
        location /api/huggingface/ {
            proxy_pass http://localhost:3001/api/huggingface/;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_cache_bypass $http_upgrade;
        }
    }
}
'@

        $nginxConfig = $nginxConfig -replace "`r`n", "`n"
        $tempNginxPath = Join-Path $tempDir "nginx.conf"
        [System.IO.File]::WriteAllText($tempNginxPath, $nginxConfig, [System.Text.UTF8Encoding]::new($false))

        # Upload and apply Nginx config
        scp -i "$SSH_KEY" $tempNginxPath "${SSH_USER}@${EC2_INSTANCE}:~/nginx.conf"
        ssh -i "$SSH_KEY" "${SSH_USER}@${EC2_INSTANCE}" "sudo cp ~/nginx.conf /etc/nginx/nginx.conf && sudo systemctl restart nginx"

        Write-Host "Deployment complete!" -ForegroundColor Green
    }
    finally {
        # Clean up local temporary files
        Remove-Item -Path $tempDir -Recurse -Force -ErrorAction SilentlyContinue
        Remove-Item -Path $archivePath -Force -ErrorAction SilentlyContinue
    }
}

# Main execution
Deploy-Backend 