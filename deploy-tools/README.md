# Deployment Tools

This directory contains scripts and tools for deploying the Paca Models application to production environments.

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
