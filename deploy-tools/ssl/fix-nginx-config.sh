#!/bin/bash

# This script fixes the Nginx configuration by increasing the server_names_hash_bucket_size

# Update the Nginx configuration
echo "Fixing Nginx configuration..."
sudo tee /etc/nginx/nginx.conf > /dev/null << 'EOF'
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

    # Increase server_names_hash_bucket_size to fix the error
    server_names_hash_bucket_size 128;

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    # Load modular configuration files from the /etc/nginx/conf.d directory.
    # See http://nginx.org/en/docs/ngx_core_module.html#include
    # for more information.
    include /etc/nginx/conf.d/*.conf;
}
EOF

# Restart Nginx
echo "Restarting Nginx..."
sudo systemctl restart nginx

# Check Nginx status
echo "Checking Nginx status..."
sudo systemctl status nginx

# Get SSL certificate from Let's Encrypt
echo "Getting SSL certificate from Let's Encrypt..."
sudo certbot --nginx -d ec2-51-20-108-61.eu-north-1.compute.amazonaws.com --non-interactive --agree-tos --email your-email@example.com

# Enable automatic renewal
sudo systemctl start certbot-renew.timer
sudo systemctl enable certbot-renew.timer

echo "HTTPS setup complete! Your backend is now accessible via HTTPS." 