#!/bin/bash
# UDF Fix Deployment Script
# This script deploys the UDF query parameter fix on the EC2 instance

set -e  # Exit on any error

echo "===== UDF Fix Deployment ====="
echo "Starting deployment at $(date)"

# Get the directory of this script
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
cd "$SCRIPT_DIR"

# Backup current Nginx configuration
echo "Backing up current Nginx configuration..."
sudo cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.backup-$(date +%Y%m%d%H%M%S)

# Copy new Nginx configuration
echo "Copying new Nginx configuration..."
sudo cp nginx.udf.conf /etc/nginx/nginx.conf

# Test Nginx configuration
echo "Testing Nginx configuration..."
sudo nginx -t

# Restart Nginx
echo "Restarting Nginx..."
sudo systemctl restart nginx
sudo systemctl status nginx

# Restart the backend service
echo "Restarting the backend service..."
# Adjust the following command based on how your backend service is managed
if [ -f "/etc/systemd/system/backend.service" ]; then
  sudo systemctl restart backend
  sudo systemctl status backend
else
  echo "Backend service unit file not found. Please restart the backend manually."
fi

# Create test log directory if it doesn't exist
sudo mkdir -p /var/log/nginx

# Test the UDF endpoints
echo -e "\n===== Testing UDF Endpoints ====="

# Function to test an endpoint
test_endpoint() {
  local url="$1"
  local name="$2"
  
  echo -e "\nTesting $name..."
  echo "URL: $url"
  
  local response
  response=$(curl -s "$url")
  local status=$?
  
  if [ $status -eq 0 ]; then
    echo "✓ Success: Received response"
    echo "Response: ${response:0:100}..."
  else
    echo "✗ Failed: No response received"
  fi
}

# Test various endpoints
test_endpoint "http://localhost/udf/health" "UDF Health Endpoint"
test_endpoint "http://localhost/udf/history?symbol=MISTRAL&resolution=D&from=1609459200&to=1614556800" "UDF History with Query Parameters"
test_endpoint "http://localhost/udf/history/MISTRAL/D/1609459200/1614556800" "UDF History with Path Parameters"

# Check Nginx logs for debugging
echo -e "\n===== Checking Nginx Logs ====="

echo "Last 10 lines from UDF debug log:"
if [ -f "/var/log/nginx/udf_debug.log" ]; then
  sudo tail -n 10 /var/log/nginx/udf_debug.log
else
  echo "UDF debug log not found yet. It will be created on the first request."
fi

echo -e "\nLast 10 lines from UDF path debug log:"
if [ -f "/var/log/nginx/udf_path_debug.log" ]; then
  sudo tail -n 10 /var/log/nginx/udf_path_debug.log
else
  echo "UDF path debug log not found yet. It will be created on the first request."
fi

echo -e "\nLast 10 lines from Nginx error log:"
sudo tail -n 10 /var/log/nginx/error.log

echo -e "\n===== Deployment Complete ====="
echo "Deployed UDF fix at $(date)"
echo "You can now access the UDF endpoints through Cloudflare at:"
echo "https://backend.alpacanetwork.ai/udf/history?symbol=MISTRAL&resolution=D&from=1609459200&to=1614556800"
echo "or with path parameters:"
echo "https://backend.alpacanetwork.ai/udf/history/MISTRAL/D/1609459200/1614556800"
echo "Please check the logs if you encounter any issues." 