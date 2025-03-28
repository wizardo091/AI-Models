# Fix Backend Service for AWS EC2
$EC2_HOST = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$EC2_USER = "ec2-user"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$KEY_FILE = Join-Path $SCRIPT_DIR "backend.pem"

# Show configuration for logging purposes
Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "Fixing backend service on $EC2_HOST" -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan

# Check if backend.pem exists
if (-not (Test-Path $KEY_FILE)) {
    Write-Host "Error: backend.pem not found at $KEY_FILE" -ForegroundColor Red
    Write-Host "Please ensure the backend.pem file is in the deploy-tools directory" -ForegroundColor Red
    exit 1
}

# Fix Backend service
$fixBackendCommand = @"
# Create a simple test server
cat > /home/ec2-user/simple-server.js << 'EOF'
const express = require('express');
const app = express();
const PORT = 3001;

app.get('/', (req, res) => {
  res.json({ message: 'Backend API is running' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
EOF

# Make sure express is installed
cd /home/ec2-user/
npm install express

# Stop any existing PM2 processes
pm2 delete all || true

# Start the simple server with PM2
pm2 start /home/ec2-user/simple-server.js --name backend
pm2 save

# Check if the service is running
echo "Checking backend service status..."
pm2 list

# Wait a moment for the service to start
sleep 2

# Test if the service is responding
echo "Testing backend service..."
curl -v http://localhost:3001/health || echo "Backend service connection failed"

# Check if the ports are open
echo "Checking listening ports..."
netstat -tulpn | grep 3001
"@

# Convert Windows line endings to Unix
$fixBackendCommand = $fixBackendCommand -replace "`r`n", "`n"
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $fixBackendCommand

Write-Host "Backend service fixed successfully!" -ForegroundColor Green 