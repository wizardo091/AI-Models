#!/bin/bash

# This script checks and updates the security group settings to allow HTTP and HTTPS traffic

# Check if the AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo "Installing AWS CLI..."
    curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
    unzip awscliv2.zip
    sudo ./aws/install
fi

# Get the instance ID
INSTANCE_ID=$(curl -s http://169.254.169.254/latest/meta-data/instance-id)
echo "Instance ID: $INSTANCE_ID"

# Get the security group ID
SECURITY_GROUP_ID=$(aws ec2 describe-instances --instance-ids $INSTANCE_ID --query "Reservations[0].Instances[0].SecurityGroups[0].GroupId" --output text)
echo "Security Group ID: $SECURITY_GROUP_ID"

# Check if port 80 is already open
HTTP_RULE=$(aws ec2 describe-security-groups --group-ids $SECURITY_GROUP_ID --query "SecurityGroups[0].IpPermissions[?ToPort==\`80\`]" --output text)
if [ -z "$HTTP_RULE" ]; then
    echo "Opening port 80 (HTTP)..."
    aws ec2 authorize-security-group-ingress --group-id $SECURITY_GROUP_ID --protocol tcp --port 80 --cidr 0.0.0.0/0
else
    echo "Port 80 (HTTP) is already open."
fi

# Check if port 443 is already open
HTTPS_RULE=$(aws ec2 describe-security-groups --group-ids $SECURITY_GROUP_ID --query "SecurityGroups[0].IpPermissions[?ToPort==\`443\`]" --output text)
if [ -z "$HTTPS_RULE" ]; then
    echo "Opening port 443 (HTTPS)..."
    aws ec2 authorize-security-group-ingress --group-id $SECURITY_GROUP_ID --protocol tcp --port 443 --cidr 0.0.0.0/0
else
    echo "Port 443 (HTTPS) is already open."
fi

echo "Security group settings updated successfully!" 