#!/bin/bash

# This script sets up HTTPS on the EC2 instance using Nginx and Let's Encrypt for Amazon Linux 2023

# Install Nginx
echo "Installing Nginx..."
sudo dnf install nginx -y
sudo systemctl start nginx
sudo systemctl enable nginx

# Create Nginx configuration for the backend
echo "Configuring Nginx..."
sudo mkdir -p /etc/nginx/conf.d
sudo tee /etc/nginx/conf.d/backend.conf > /dev/null << 'EOF'
server {
    listen 80;
    server_name ec2-51-20-108-61.eu-north-1.compute.amazonaws.com;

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
EOF

# Make sure the Nginx configuration is included
echo "include /etc/nginx/conf.d/*.conf;" | sudo tee -a /etc/nginx/nginx.conf

# Reload Nginx to apply the configuration
sudo systemctl reload nginx

# Get SSL certificate from Let's Encrypt
echo "Getting SSL certificate from Let's Encrypt..."
sudo certbot --nginx -d ec2-51-20-108-61.eu-north-1.compute.amazonaws.com --non-interactive --agree-tos --email your-email@example.com

# Enable automatic renewal
sudo systemctl start certbot-renew.timer
sudo systemctl enable certbot-renew.timer

# Reload Nginx again to apply the SSL configuration
sudo systemctl reload nginx

echo "HTTPS setup complete! Your backend is now accessible via HTTPS." 