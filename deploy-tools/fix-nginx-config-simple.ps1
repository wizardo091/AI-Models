# Fix Nginx Configuration for AWS EC2 - Simple Version
$EC2_HOST = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$EC2_USER = "ec2-user"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$KEY_FILE = Join-Path $SCRIPT_DIR "backend.pem"

# Show configuration for logging purposes
Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "Fixing Nginx configuration on $EC2_HOST (Simple Version)" -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan

# Check if backend.pem exists
if (-not (Test-Path $KEY_FILE)) {
    Write-Host "Error: backend.pem not found at $KEY_FILE" -ForegroundColor Red
    Write-Host "Please ensure the backend.pem file is in the deploy-tools directory" -ForegroundColor Red
    exit 1
}

# Create a simplified Nginx configuration
$fixNginxCommand = @'
# Stop Nginx first
sudo systemctl stop nginx

# Create a simpler Nginx configuration 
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

        location / {
            proxy_pass http://127.0.0.1:3001;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
        }
    }
}
EOF

# Remove any existing configuration files to avoid conflicts
sudo rm -f /etc/nginx/conf.d/*.conf

# Test Nginx configuration
echo "Testing Nginx configuration..."
sudo nginx -t

# If the test passes, restart Nginx
if [ $? -eq 0 ]; then
    echo "Nginx configuration is valid. Starting Nginx..."
    sudo systemctl start nginx
    sudo systemctl status nginx
    
    # Test if the API is accessible through Nginx
    echo "Testing API access through Nginx..."
    curl -I http://localhost/api/tokens
else
    echo "Nginx configuration test failed. Please check the error message above."
fi

# Check if we can connect to the API directly
echo "Testing direct API access..."
curl -I http://localhost:3001/api/tokens
'@

# Convert Windows line endings to Unix
$fixNginxCommand = $fixNginxCommand -replace "`r`n", "`n"
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $fixNginxCommand

Write-Host "Nginx configuration fix attempt completed!" -ForegroundColor Green 