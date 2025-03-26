#!/bin/bash

# Configuration
EC2_HOST="ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
EC2_USER="ec2-user"
KEY_FILE="backend.pem"

# Copy the NGINX configuration file to the EC2 instance
echo "Copying NGINX configuration to EC2..."
scp -i $KEY_FILE nginx.conf $EC2_USER@$EC2_HOST:/tmp/nginx.conf

# Update NGINX configuration and restart the service
echo "Updating NGINX configuration..."
ssh -i $KEY_FILE $EC2_USER@$EC2_HOST "sudo cp /tmp/nginx.conf /etc/nginx/conf.d/paca-backend.conf && \
    sudo rm -f /tmp/nginx.conf && \
    sudo nginx -t && \
    sudo systemctl restart nginx && \
    echo 'NGINX configuration updated successfully!'"

# Check NGINX status
echo "Checking NGINX status..."
ssh -i $KEY_FILE $EC2_USER@$EC2_HOST "sudo systemctl status nginx | cat && \
    echo 'Testing HTTPS connection...' && \
    curl -k -I https://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com" 