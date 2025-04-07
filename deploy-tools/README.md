# Deployment Tools

This directory contains scripts for deploying, configuring, and testing the AlpacaNetwork backend and API services.

## Consolidated Approach

To simplify deployment and management, we've created a unified deployment script that consolidates the functionality of multiple scripts:

### Unified Deployment Script

The `unified-deploy.ps1` script provides a consolidated interface for common deployment tasks:

```powershell
# Verify all API endpoints
.\unified-deploy.ps1 -Action verify-apis

# Deploy the full backend
.\unified-deploy.ps1 -Action deploy-backend

# Deploy the simple server (for quick testing/debugging)
.\unified-deploy.ps1 -Action deploy-simple

# Fix the Nginx configuration
.\unified-deploy.ps1 -Action fix-nginx
```

### Available Actions

- **verify-apis**: Tests all API endpoints to ensure they're working correctly
- **deploy-backend**: Builds and deploys the full TypeScript backend
- **deploy-simple**: Deploys a simplified Express server that implements all API endpoints with mock data
- **fix-nginx**: Updates the Nginx configuration to properly proxy all API endpoints

## API Endpoints

The backend exposes the following API endpoints:

### UDF API (TradingView)

- `GET /api/udf/health`: Health check endpoint
- `GET /api/udf/config`: Configuration for the UDF API
- `GET /api/udf/symbols`: Symbol information (requires `symbol` query parameter)
- `GET /api/udf/history`: Historical price data (requires `symbol`, `resolution`, `from`, `to` query parameters)

### Token API

- `GET /api/tokens`: List of all tokens
- `GET /api/tokens/holders/:tokenAddress`: Token holders for a specific token

### Auth API

- `GET /api/auth/status`: Authentication status endpoint

### Portfolio API

- `GET /api/portfolio`: Basic portfolio information
- `GET /api/portfolio/getHolding`: Detailed portfolio holdings (requires `address` query parameter)

### Assets API

- `GET /api/assets`: List of available assets

### Huggingface API

- `GET /api/huggingface/models`: List of available models

## Legacy Scripts

The following scripts are maintained for backward compatibility but are superseded by the unified deployment script:

### Deployment Scripts

- `deploy.ps1`: Original deployment script
- `clean-deploy.ps1`: Streamlined deployment script
- `redeploy-backend.ps1`: Script to redeploy the backend

### API Verification Scripts

- `verify-api.ps1`: Basic API verification
- `verify-udf-api.ps1`: UDF API verification
- `verify-all-apis.ps1`: Comprehensive API verification

### Nginx Configuration Scripts

- `fix-nginx.ps1`: Basic Nginx configuration fix
- `fix-nginx-simple.ps1`: Simplified Nginx configuration
- `fix-nginx-all-apis.ps1`: Configure Nginx for all API endpoints

### Test Servers

- `simple-server.js`: Minimal test server
- `simple-udf-server.js`: UDF API test server
- `simple-test-server.js`: Comprehensive test server with all API endpoints

## Server Information

- EC2 Instance: `ec2-51-20-108-61.eu-north-1.compute.amazonaws.com`
- Nginx Configuration: `/etc/nginx/nginx.conf`
- Backend Directory: `~/paca-models-backend`
- PM2 Service Name: `paca-backend`

## Directory Structure

The deploy-tools directory is organized as follows:

- `/setup` - Contains scripts for setting up the EC2 instance and infrastructure

  - `setup-backend.sh` - Main script for backend setup
  - `open-ports.sh` - Script for configuring AWS security groups

- `/ssl` - Contains scripts related to SSL/HTTPS configuration

  - `setup-https.sh` - Configures HTTPS
  - `setup-https-al2023.sh` - Configures HTTPS specifically for Amazon Linux 2023
  - `fix-nginx-config.sh` - Fixes Nginx configuration for HTTPS
  - `get-ssl-cert.sh` - Gets SSL certificates
  - `setup-self-signed-ssl.sh` - Sets up self-signed SSL certificates

- `/maintenance` - Contains scripts for maintaining and updating the backend

  - (Currently empty, will contain maintenance scripts)

- `/hotfixes` - Contains temporary scripts used for specific hotfixes

  - Various scripts for token deduplication hotfix

- Root directory - Contains main deployment scripts
  - `deploy.sh` - Bash script for deploying from Linux/Mac
  - `deploy.ps1` - PowerShell script for deploying from Windows
  - `ecosystem.config.js` - PM2 configuration for the backend
  - `ecosystem.config.example.js` - Example PM2 configuration

## Backend Deployment

The backend is deployed to an EC2 instance on AWS. The following scripts are available for backend deployment:

### `setup/setup-backend.sh`

This is the main script for setting up the backend on an EC2 instance. It includes all the necessary steps for deploying the backend, setting up Nginx, and configuring HTTPS.

**Usage:**

```bash
./setup/setup-backend.sh [--with-ssl]
```

**Options:**

- `--with-ssl`: If provided, the script will also set up HTTPS with a self-signed certificate.

**What it does:**

1. Deploys the backend code to the EC2 instance
2. Sets up the environment variables
3. Fixes ABI paths in the compiled code
4. Creates a PM2 ecosystem configuration file
5. Restarts the backend service
6. (Optional) Sets up HTTPS with Nginx and a self-signed certificate

### `deploy.sh`

This script deploys the backend code to the EC2 instance.

**Usage:**

```bash
./deploy.sh
```

## Frontend Deployment

The frontend is deployed to Vercel. To deploy the frontend:

1. Build the frontend:

```bash
cd web
npm run build
```

2. Deploy to Vercel:

```bash
vercel --prod
```

## SSL Configuration

For production environments, it's recommended to use a proper SSL certificate from a trusted certificate authority. The `--with-ssl` option in the `setup-backend.sh` script sets up a self-signed certificate, which is suitable for development and testing but will show security warnings in browsers.

For production, consider using Let's Encrypt to obtain a free SSL certificate:

1. Install Certbot on the EC2 instance
2. Obtain a certificate using Certbot
3. Configure Nginx to use the certificate

## Security Considerations

- The `backend.pem` private key should never be committed to the repository
- Environment variables containing sensitive information should be kept secure
- AWS security groups should be configured to allow only necessary traffic

## Troubleshooting

### Mixed Content Errors

If you encounter mixed content errors when accessing the frontend, it means the frontend (served over HTTPS) is trying to access the backend over HTTP. There are two solutions:

1. Set up HTTPS on the backend using the `--with-ssl` option in the `setup-backend.sh` script
2. Use the proxy API route in the Next.js application to forward requests to the backend

### Connection Issues

If you're unable to connect to the backend:

1. Check that the EC2 instance is running
2. Verify that the security group allows traffic on the necessary ports (80, 443, 3001)
3. Check the backend logs using `pm2 logs paca-backend`

## Environment Variables

The backend requires the following environment variables:

- `NODE_ENV`: The environment (production, development, test)
- `MONGO_URI`: MongoDB connection string (optional in production)
- `RPC_URL`: Blockchain RPC URL
- `BONDING_CONTRACT_ADDRESS`: Address of the bonding contract
- `TOKEN_ADDRESS`: Address of the token contract
- `BASESCAN_API_KEY`: API key for BaseScan token holder data

## API Key Security

**IMPORTANT:** The `BASESCAN_API_KEY` is a premium API key and should never be hardcoded in source files or committed to the repository.

### Setting Up API Keys for Development

1. Create a `.env` file in the `web` directory (use `.env.example` as a template)
2. Create a `.env` file in the `backend` directory (use `.env.example` as a template)
3. Add your BaseScan API key to both files:

   ```
   # In web/.env
   NEXT_PUBLIC_BASESCAN_API_KEY=your_api_key_here

   # In backend/.env
   BASESCAN_API_KEY=your_api_key_here
   ```

4. Ensure `.env` files are in your `.gitignore` to prevent them from being committed

### Setting Up API Keys for Deployment

When deploying, set the API key as an environment variable before running the deployment scripts:

#### Linux/Mac:

```bash
export BASESCAN_API_KEY=your_api_key_here
./setup/setup-backend.sh
```

#### Windows:

```powershell
$env:BASESCAN_API_KEY = "your_api_key_here"
./deploy.ps1
```

#### Vercel (Frontend):

For Vercel deployments, you need to set up the environment variables in the Vercel dashboard:

1. Go to your project in the Vercel dashboard
2. Navigate to Settings > Environment Variables
3. Add a new environment variable:
   - Name: `NEXT_PUBLIC_BASESCAN_API_KEY`
   - Value: Your BaseScan API key
4. Save the changes
5. Redeploy your application to apply the new environment variables

The deployment scripts will check for this environment variable and inject it into the appropriate configuration files on the server.

## CORS Configuration

The backend is configured to allow requests from all origins. If you need to restrict this, modify the CORS configuration in `src/server.ts`.

## Files

- `backend.pem`: Private key file for SSH access to the EC2 instance
- `.gitignore`: Prevents sensitive files like private keys from being committed to the repository

## Deployed Backend

The backend is currently deployed to:

- EC2 Instance ID: i-0afacdfa21611d76c
- Public DNS: ec2-51-20-108-61.eu-north-1.compute.amazonaws.com
- Public IP: 51.20.108.61
- Port: 3001
- Full URL: http://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com:3001

### Managing the Deployed Backend

You can manage the deployed backend using SSH and PM2:

```bash
# SSH into the EC2 instance
ssh -i backend.pem ec2-user@ec2-51-20-108-61.eu-north-1.compute.amazonaws.com

# Check the status of the backend server
pm2 status

# View the logs of the backend server
pm2 logs paca-backend

# Restart the backend server
pm2 restart paca-backend

# Stop the backend server
pm2 stop paca-backend

# Start the backend server
pm2 start paca-backend
```

## Updating the Frontend

After deploying the backend, you need to update the frontend to point to the EC2 instance. Edit the `web/.env` file and update the `NEXT_PUBLIC_API_URL` to:

```
NEXT_PUBLIC_API_URL=http://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com:3001
```

Then rebuild and deploy the frontend.

# UDF Proxy Solution

This directory contains tools to work around Cloudflare query parameter issues by directly accessing the UDF history endpoint on the EC2 instance.

## Overview

The Cloudflare proxy is returning 502 Bad Gateway errors for certain endpoints on the backend API server, specifically the UDF history endpoint. This happens despite the EC2 origin server being correctly configured and responding properly to direct requests.

## Solutions

### 1. Node.js Proxy Server (Recommended)

A Node.js server that proxies requests to the EC2 instance, bypassing Cloudflare.

#### Installation

```bash
cd deploy-tools
npm install
node udf-proxy.js
```

#### Usage

Access the proxy at:

- http://localhost:3000/udf/history?symbol=MISTRAL&resolution=D&from=1609459200&to=1614556800
- http://localhost:3000/udf/history/MISTRAL/D/1609459200/1614556800

### 2. HTML Frontend Proxy

A simple HTML page that makes direct requests to the EC2 instance from the browser.

#### Usage

Open `proxy-solution.html` in a web browser. Note that CORS restrictions may apply depending on your setup.

### 3. Server Configuration Scripts

Several Nginx configuration scripts are included to troubleshoot and fix the issue:

- `final-fix.ps1`: Deploys a minimal Nginx configuration with URI capture
- `cloudflare-special-fix.ps1`: Deploys a specialized Nginx configuration for Cloudflare
- `test-query.sh`: Tests query parameter handling on the server

## Troubleshooting

If you encounter issues:

1. Check the detailed analysis in `cloudflare-issue-summary.md`
2. Run tests with `cloudflare-test.ps1` to see detailed error information
3. Verify direct access to the EC2 instance works: http://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com/udf/history?symbol=MISTRAL&resolution=D&from=1609459200&to=1614556800

## Production Deployment

To deploy the Node.js proxy in production:

### Using PM2

```bash
npm install -g pm2
pm2 start udf-proxy.js
pm2 startup
pm2 save
```

### Using Docker

Create a Dockerfile:

```dockerfile
FROM node:14-alpine
WORKDIR /app
COPY package.json .
COPY udf-proxy.js .
RUN npm install
EXPOSE 3000
CMD ["node", "udf-proxy.js"]
```

Build and run:

```bash
docker build -t udf-proxy .
docker run -p 3000:3000 udf-proxy
```
