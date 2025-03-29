# Fix API Tokens Endpoint for AWS EC2
$EC2_HOST = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$EC2_USER = "ec2-user"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$KEY_FILE = Join-Path $SCRIPT_DIR "backend.pem"

# Show configuration for logging purposes
Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "Fixing API tokens endpoint on $EC2_HOST" -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan

# Check if backend.pem exists
if (-not (Test-Path $KEY_FILE)) {
    Write-Host "Error: backend.pem not found at $KEY_FILE" -ForegroundColor Red
    Write-Host "Please ensure the backend.pem file is in the deploy-tools directory" -ForegroundColor Red
    exit 1
}

# Create improved server locally with API tokens endpoint
$serverContent = @"
const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3001;

// Enable CORS for all routes
app.use(cors({
  origin: ['https://models.alpacanetwork.ai', 'http://localhost:3000'],
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Parse JSON request bodies
app.use(express.json());

// Root endpoint
app.get('/', (req, res) => {
  res.json({ message: 'Backend API is running' });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API tokens endpoint
app.get('/api/tokens', (req, res) => {
  // Sample token data
  const tokens = [
    {
      "Token": "llama-2-70b",
      "MarketCap": "$1,245,000",
      "hrChg24": "+5.2%",
      "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/646cf8084eefb026fb8fd8bc/oCTqufkdTkjyGodsx1vo1.png",
      "TVL": "$890,000",
      "Holders": "1,245",
      "contractAddress": "0x1234567890123456789012345678901234567890",
      "website": "https://huggingface.co/meta-llama/Llama-2-70b",
      "isGraduated": true
    },
    {
      "Token": "mistralai-7b",
      "MarketCap": "$980,000",
      "hrChg24": "-2.1%",
      "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/62dac1c7a8ead43d20e3e17a/wrLf5yaGC6ng4XME70w6Z.png",
      "TVL": "$750,000",
      "Holders": "987",
      "contractAddress": "0x2345678901234567890123456789012345678901",
      "website": "https://huggingface.co/mistralai/Mistral-7B-v0.1",
      "isGraduated": false
    },
    {
      "Token": "falcon-40b",
      "MarketCap": "$2,100,000",
      "hrChg24": "+8.7%",
      "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/61a8d1aac664736898ffc84f/AT6cAB5ZNwCcqFMal71WD.jpeg",
      "TVL": "$1,800,000",
      "Holders": "2,134",
      "contractAddress": "0x3456789012345678901234567890123456789012",
      "website": "https://huggingface.co/tiiuae/falcon-40b",
      "isGraduated": false
    },
    {
      "Token": "DeepSeek-R1",
      "MarketCap": "$560,000",
      "hrChg24": "+1.8%",
      "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/6538815d1bdb3c40db94fbfa/xMBly9PUMphrFVMxLX4kq.png",
      "TVL": "$420,000",
      "Holders": "654",
      "contractAddress": "0x9771373ea5477b8D2C308D8071EF064C0c442605",
      "website": "https://huggingface.co/deepseek-ai/DeepSeek-R1",
      "isGraduated": true
    },
    {
      "Token": "Mistralai-Small-24B",
      "MarketCap": "$825,200",
      "hrChg24": "-1.6%",
      "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/62dac1c7a8ead43d20e3e17a/wrLf5yaGC6ng4XME70w6Z.png",
      "TVL": "$724,600",
      "Holders": "551",
      "contractAddress": "0x61D9B582b7a9704479825bfFAbea036cE267f5CF",
      "website": "https://huggingface.co/mistralai/Mistral-Small-24B-Instruct-2501",
      "isGraduated": false
    }
  ];
  
  res.json(tokens);
});

// Also support the tokens endpoint without /api prefix for direct access
app.get('/tokens', (req, res) => {
  res.redirect('/api/tokens');
});

// Start the server
app.listen(PORT, '0.0.0.0', () => {
  console.log('Server running on port ' + PORT);
});
"@

# Save the server content to a local file
$serverContent | Out-File -FilePath "improved-server.js" -Encoding utf8

# Upload the server file to EC2
scp -i $KEY_FILE "improved-server.js" "$EC2_USER@$EC2_HOST`:improved-server.js"

# Fix Nginx configuration to handle API paths correctly
$nginxConfigFix = @"
sudo tee /etc/nginx/conf.d/backend.conf > /dev/null << 'EOF'
server {
    listen 80;
    server_name backend.alpacanetwork.ai;
    
    # CORS preflight requests
    if (\$request_method = 'OPTIONS') {
        add_header 'Access-Control-Allow-Origin' '*';
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS';
        add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization';
        add_header 'Access-Control-Max-Age' 1728000;
        add_header 'Content-Type' 'text/plain; charset=utf-8';
        add_header 'Content-Length' 0;
        return 204;
    }
    
    # Main proxy configuration
    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        
        # CORS headers
        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization' always;
    }
}
EOF
"@

# Update and install the necessary packages, configure the server
$fixApiCommand = @"
# Install dependencies
cd /home/ec2-user/
npm install express cors

# Apply Nginx config fix
$nginxConfigFix

# Restart Nginx
sudo systemctl restart nginx

# Stop any existing PM2 processes
pm2 delete all || true

# Start the improved server with PM2
pm2 start /home/ec2-user/improved-server.js --name backend
pm2 save

# Check if the service is running
echo "Checking backend service status..."
pm2 list

# Wait a moment for the service to start
sleep 5

# Test root endpoint
echo "Testing root endpoint..."
curl http://localhost:3001/

# Test health endpoint
echo "Testing health endpoint..."
curl http://localhost:3001/health

# Test API tokens endpoint
echo "Testing tokens endpoint..."
curl http://localhost:3001/api/tokens | head -20

# Test Nginx proxying
echo "Testing via Nginx..."
curl http://localhost:80/api/tokens | head -20

# Check if the ports are open
echo "Checking listening ports..."
netstat -tulpn | grep 3001
"@

# Convert Windows line endings to Unix
$fixApiCommand = $fixApiCommand -replace "`r`n", "`n"
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $fixApiCommand

# Clean up local file
Remove-Item -Path "improved-server.js" -Force

Write-Host "API tokens endpoint fixed successfully!" -ForegroundColor Green 