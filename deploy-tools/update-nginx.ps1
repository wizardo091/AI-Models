# Configuration
$EC2_HOST = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$EC2_USER = "ec2-user"
$KEY_FILE = "deploy-tools/backend.pem"

# Copy the NGINX configuration file to the EC2 instance
Write-Host "Copying NGINX configuration to EC2..."
scp -i $KEY_FILE deploy-tools/nginx.conf "$EC2_USER@$EC2_HOST`:/tmp/nginx.conf"

# Update NGINX configuration and restart the service
Write-Host "Updating NGINX configuration..."
$updateCommand = @"
sudo cp /tmp/nginx.conf /etc/nginx/conf.d/paca-backend.conf
sudo rm -f /tmp/nginx.conf
sudo nginx -t
sudo systemctl restart nginx
echo 'NGINX configuration updated successfully!'
"@

# Convert Windows line endings to Unix
$updateCommand = $updateCommand -replace "`r`n", "`n"
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $updateCommand

# Check NGINX status
Write-Host "Checking NGINX status..."
$checkCommand = @"
echo 'NGINX status:'
sudo systemctl status nginx | cat
echo 'Testing HTTPS connection:'
curl -k -I https://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com
"@

# Convert Windows line endings to Unix
$checkCommand = $checkCommand -replace "`r`n", "`n"
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $checkCommand 