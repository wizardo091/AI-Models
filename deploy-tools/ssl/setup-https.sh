#!/bin/bash

# This script sets up HTTPS on the EC2 instance using Nginx and Let's Encrypt

# Install Nginx
echo "Installing Nginx..."
sudo amazon-linux-extras install nginx1 -y
sudo systemctl start nginx
sudo systemctl enable nginx

# Install Certbot (Let's Encrypt client)
echo "Installing Certbot..."
sudo amazon-linux-extras install epel -y
sudo yum install certbot python-certbot-nginx -y

# Create Nginx configuration for the backend
echo "Configuring Nginx..."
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

# Reload Nginx to apply the configuration
sudo systemctl reload nginx

# Get SSL certificate from Let's Encrypt
echo "Getting SSL certificate from Let's Encrypt..."
sudo certbot --nginx -d ec2-51-20-108-61.eu-north-1.compute.amazonaws.com --non-interactive --agree-tos --email your-email@example.com

# Reload Nginx again to apply the SSL configuration
sudo systemctl reload nginx

echo "HTTPS setup complete! Your backend is now accessible via HTTPS." 