#!/bin/bash

# Configuration
EC2_HOST="ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
EC2_USER="ec2-user"
KEY_FILE="backend.pem"
BACKEND_DIR="../backend"
REMOTE_DIR="/home/ec2-user/paca-models-backend"

# Create a temporary deployment directory
echo "Creating deployment package..."
mkdir -p deploy
cp -r $BACKEND_DIR/* deploy/
cp $BACKEND_DIR/.env deploy/

# Remove node_modules and other unnecessary files
rm -rf deploy/node_modules
rm -rf deploy/dist

# Create the remote directory on the EC2 instance
echo "Creating remote directory..."
ssh -i $KEY_FILE $EC2_USER@$EC2_HOST "mkdir -p $REMOTE_DIR"

# Transfer the files to the EC2 instance
echo "Transferring files to EC2 instance..."
scp -i $KEY_FILE -r deploy/* $EC2_USER@$EC2_HOST:$REMOTE_DIR/

# Install dependencies and build the backend on the EC2 instance
echo "Setting up the backend on the EC2 instance..."
ssh -i $KEY_FILE $EC2_USER@$EC2_HOST "cd $REMOTE_DIR && \
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.3/install.sh | bash && \
    source ~/.nvm/nvm.sh && \
    nvm install 16 && \
    npm install && \
    npm run build && \
    echo 'Setting up PM2 for process management...' && \
    npm install -g pm2 && \
    pm2 startup && \
    pm2 start dist/backend/src/server.js --name paca-backend && \
    pm2 save"

# Clean up
echo "Cleaning up..."
rm -rf deploy

echo "Deployment completed successfully!" 