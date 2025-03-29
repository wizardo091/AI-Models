# Fix Nginx Configuration
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$KEY_FILE = Join-Path $SCRIPT_DIR "backend.pem"
$EC2_HOST = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$EC2_USER = "ec2-user"

# Generate a proper Nginx configuration
$nginxConfig = @'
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
    server_names_hash_bucket_size 128;

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    # Load modular configuration files from the /etc/nginx/conf.d directory
    include /etc/nginx/conf.d/*.conf;
}
'@

# Generate a proper site configuration
$nginxSiteConfig = @'
server {
    listen 80;
    server_name backend.alpacanetwork.ai;
    
    # CORS headers
    add_header 'Access-Control-Allow-Origin' '*' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization' always;

    # Handle OPTIONS method
    if ($request_method = 'OPTIONS') {
        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization' always;
        add_header 'Access-Control-Max-Age' 1728000;
        add_header 'Content-Type' 'text/plain; charset=utf-8';
        add_header 'Content-Length' 0;
        return 204;
    }

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
'@

Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "Fixing Nginx configuration" -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan

# Save configuration files locally
$nginxConfig | Out-File -FilePath "nginx.conf" -Encoding utf8 -NoNewline
$nginxSiteConfig | Out-File -FilePath "backend.conf" -Encoding utf8 -NoNewline

# Fix line endings
(Get-Content -Path "nginx.conf" -Raw) -replace "`r`n", "`n" | Set-Content -Path "nginx.conf" -NoNewline
(Get-Content -Path "backend.conf" -Raw) -replace "`r`n", "`n" | Set-Content -Path "backend.conf" -NoNewline

# Upload the fixed configuration files
Write-Host "Uploading fixed Nginx configuration files..." -ForegroundColor Green
scp -i $KEY_FILE "nginx.conf" "$($EC2_USER)@$($EC2_HOST):/tmp/nginx.conf"
scp -i $KEY_FILE "backend.conf" "$($EC2_USER)@$($EC2_HOST):/tmp/backend.conf"

# Move configuration files into place and fix permissions
$sshCommands = @"
sudo mkdir -p /etc/nginx/conf.d
sudo mv /tmp/nginx.conf /etc/nginx/nginx.conf
sudo mv /tmp/backend.conf /etc/nginx/conf.d/backend.conf
sudo chmod 644 /etc/nginx/nginx.conf
sudo chmod 644 /etc/nginx/conf.d/backend.conf
sudo nginx -t
sudo systemctl start nginx
sudo systemctl status nginx
"@

Write-Host "Applying configuration and restarting Nginx..." -ForegroundColor Green
ssh -i $KEY_FILE "$($EC2_USER)@$($EC2_HOST)" $sshCommands

# Clean up local files
Remove-Item -Path "nginx.conf" -Force
Remove-Item -Path "backend.conf" -Force

Write-Host "Testing API endpoint..." -ForegroundColor Green
$testCommand = @"
ssh -i $KEY_FILE "$($EC2_USER)@$($EC2_HOST)" "curl -v http://localhost:80/api/tokens | head -20"
"@

Invoke-Expression $testCommand

Write-Host "`nNginx configuration has been fixed and applied." -ForegroundColor Green
Write-Host "Run the verification script again to confirm: ./deploy-tools/verify-api.ps1" -ForegroundColor Cyan 