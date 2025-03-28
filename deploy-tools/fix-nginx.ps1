# Fix Nginx Configuration for AWS EC2 Backend
$EC2_HOST = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$EC2_USER = "ec2-user"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$KEY_FILE = Join-Path $SCRIPT_DIR "backend.pem"

# Show configuration for logging purposes
Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "Fixing Nginx configuration on $EC2_HOST" -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan

# Check if backend.pem exists
if (-not (Test-Path $KEY_FILE)) {
    Write-Host "Error: backend.pem not found at $KEY_FILE" -ForegroundColor Red
    Write-Host "Please ensure the backend.pem file is in the deploy-tools directory" -ForegroundColor Red
    exit 1
}

# Fix Nginx configuration
$fixNginxCommand = @"
# Create a minimal working Nginx config
sudo bash -c 'cat > /etc/nginx/conf.d/backend.conf << EOF
server {
    listen 80;
    server_name backend.alpacanetwork.ai;
    
    location / {
        proxy_pass http://127.0.0.1:3001;
    }
}
EOF'

# Test and restart Nginx
sudo nginx -t
sudo systemctl restart nginx

# Check Nginx status
echo "Checking Nginx status..."
sudo systemctl status nginx | cat

# Test the connection
echo "Testing internal HTTP connection..."
curl -I http://localhost:80 || echo "Internal HTTP connection failed"

# Check the Node.js service
echo "Checking Node.js service..."
pm2 list
"@

# Convert Windows line endings to Unix
$fixNginxCommand = $fixNginxCommand -replace "`r`n", "`n"
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $fixNginxCommand

Write-Host "Nginx configuration fixed successfully!" -ForegroundColor Green 