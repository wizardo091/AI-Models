#!/bin/bash

# This script sets up the backend on an EC2 instance
# It includes all the necessary steps for deploying the backend, setting up Nginx, and configuring HTTPS

# Usage: ./setup-backend.sh [--with-ssl]
# If --with-ssl is provided, the script will also set up HTTPS with a self-signed certificate

# Exit on error
set -e

# Check if SSL setup is requested
SETUP_SSL=false
if [ "$1" == "--with-ssl" ]; then
  SETUP_SSL=true
fi

# Check if BASESCAN_API_KEY is set
if [ -z "$BASESCAN_API_KEY" ]; then
  echo "Error: BASESCAN_API_KEY environment variable is not set"
  echo "Please set it before running this script: export BASESCAN_API_KEY=your_api_key"
  exit 1
fi

# Deploy the backend
echo "Deploying the backend..."
cd "$(dirname "$0")"
./deploy.sh

# SSH into the EC2 instance and set up the environment
echo "Setting up the environment on the EC2 instance..."
ssh -i backend.pem ec2-user@ec2-51-20-108-61.eu-north-1.compute.amazonaws.com << EOF
# Fix ABI paths
cd /home/ec2-user/paca-models-backend
sed -i 's|../../../web/abi/Bonding.json|../../abi/Bonding.json|g' dist/src/services/tokenService.js
sed -i 's|../../../web/abi/FERC20.json|../../abi/FERC20.json|g' dist/src/services/tokenService.js

# Set useMockData to false
sed -i 's/private useMockData: boolean = true;/private useMockData: boolean = false;/g' src/services/tokenService.ts
npm run build

# Create ecosystem.config.js with the API key from environment variable
cat > ecosystem.config.js << EOFPM2
module.exports = {
  apps: [{
    name: "paca-backend",
    script: "/home/ec2-user/paca-models-backend/dist/src/server.js",
    env: {
      NODE_ENV: "production",
      MONGO_URI: "mongodb://127.0.0.1:27017/huggingface_db",
      RPC_URL: "https://mainnet.base.org",
      BONDING_CONTRACT_ADDRESS: "0x98A27F70e867d77ad8647528Cb6dD3e17C465441",
      TOKEN_ADDRESS: "0x4CE83Bdf77578f43988bFd81953072AFd59e32e6",
      BASE_SEPOLIA_RPC_URL: "https://sepolia.base.org",
      BASESCAN_API_KEY: "${BASESCAN_API_KEY}"
    }
  }]
}
EOFPM2

# Restart the backend
pm2 restart ecosystem.config.js
pm2 save
EOF

# Set up HTTPS if requested
if [ "$SETUP_SSL" = true ]; then
  echo "Setting up HTTPS with a self-signed certificate..."
  ssh -i backend.pem ec2-user@ec2-51-20-108-61.eu-north-1.compute.amazonaws.com << 'EOF'
  # Install Nginx
  sudo dnf install nginx -y
  sudo systemctl start nginx
  sudo systemctl enable nginx

  # Create a directory for the SSL certificate
  sudo mkdir -p /etc/nginx/ssl

  # Generate a self-signed SSL certificate
  sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout /etc/nginx/ssl/nginx.key \
    -out /etc/nginx/ssl/nginx.crt \
    -subj "/C=US/ST=State/L=City/O=Organization/CN=ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"

  # Update the Nginx configuration
  sudo tee /etc/nginx/conf.d/backend.conf > /dev/null << 'EOFNGINX'
server {
    listen 80;
    server_name ec2-51-20-108-61.eu-north-1.compute.amazonaws.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name ec2-51-20-108-61.eu-north-1.compute.amazonaws.com;

    ssl_certificate /etc/nginx/ssl/nginx.crt;
    ssl_certificate_key /etc/nginx/ssl/nginx.key;
    
    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-SHA384;
    ssl_session_timeout 10m;
    ssl_session_cache shared:SSL:10m;
    
    # Proxy to the Node.js application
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
EOFNGINX

  # Fix Nginx configuration
  sudo tee /etc/nginx/nginx.conf > /dev/null << 'EOFNGINXCONF'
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
EOFNGINXCONF

  # Restart Nginx
  sudo systemctl restart nginx
EOF
fi

echo "Backend setup complete!"
echo "The backend is now accessible at http://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com:3001"
if [ "$SETUP_SSL" = true ]; then
  echo "HTTPS is also available at https://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
fi 