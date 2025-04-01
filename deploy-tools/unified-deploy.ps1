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
        ssh -i "$SSH_KEY" "${SSH_USER}@${EC2_INSTANCE}" @"
#!/bin/bash

# Stop existing processes
pm2 delete all || true

# Clean up and create directory
/bin/rm -rf ~/backend
/bin/mkdir -p ~/backend

# Extract uploaded files
/usr/bin/unzip -o ~/backend.zip -d ~/backend

# Set up backend
cd ~/backend

# Install global dependencies
npm install -g pm2

# Install project dependencies
npm ci

# Build TypeScript
echo "Building TypeScript..."
npm run build

# Verify the build
echo "Verifying build..."
if [ ! -f "dist/server.js" ]; then
    echo "Build failed - server.js not found"
    echo "Contents of dist directory:"
    ls -R dist/ || echo "dist directory not found"
    echo "Contents of current directory:"
    ls -la
    echo "Contents of package.json:"
    cat package.json
    echo "Contents of tsconfig.json:"
    cat tsconfig.json
    exit 1
fi

# Start the server using PM2
pm2 start dist/server.js --name backend --no-autorestart
pm2 save
pm2 logs backend --lines 20 --nostream
"@
        
        # Configure Nginx
        Write-Host "Configuring Nginx..." -ForegroundColor Cyan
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

    access_log  /var/log/nginx/access.log  main;

    sendfile            on;
    tcp_nopush          on;
    tcp_nodelay         on;
    keepalive_timeout   65;
    types_hash_max_size 4096;

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    server {
        listen 80;
        server_name _;

        # Enable debug logging
        error_log /var/log/nginx/error.log debug;
        access_log /var/log/nginx/access.log combined;

        # Proxy all requests to the backend
        location / {
            proxy_pass http://localhost:3001;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
'@
        
        # Save and upload Nginx config without BOM
        $nginxConfig = $nginxConfig.TrimStart() -replace "`r`n", "`n"
        [System.IO.File]::WriteAllText("$tempDir/nginx.conf", $nginxConfig, [System.Text.UTF8Encoding]::new($false))
        scp -i "$SSH_KEY" "$tempDir/nginx.conf" "${SSH_USER}@${EC2_INSTANCE}:~/nginx.conf"
        
        # Apply Nginx configuration
        ssh -i "$SSH_KEY" "${SSH_USER}@${EC2_INSTANCE}" @"
sudo yum install -y nginx
sudo mv ~/nginx.conf /etc/nginx/nginx.conf
sudo nginx -t && sudo systemctl restart nginx
sudo systemctl status nginx
"@
        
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