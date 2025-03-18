#!/bin/bash

# This script gets an SSL certificate from Let's Encrypt

# Replace this with your actual email address
EMAIL="your.actual.email@example.com"

# Get SSL certificate from Let's Encrypt
echo "Getting SSL certificate from Let's Encrypt..."
sudo certbot --nginx -d ec2-51-20-108-61.eu-north-1.compute.amazonaws.com --non-interactive --agree-tos --email $EMAIL

# Enable automatic renewal
sudo systemctl start certbot-renew.timer
sudo systemctl enable certbot-renew.timer

echo "SSL certificate setup complete! Your backend is now accessible via HTTPS." 