# Deployment Tools

This directory contains scripts and tools for deploying the Paca Models application to production environments.

## Backend Deployment

The backend is deployed to an EC2 instance on AWS. The following scripts are available for backend deployment:

### `setup-backend.sh`

This is the main script for setting up the backend on an EC2 instance. It includes all the necessary steps for deploying the backend, setting up Nginx, and configuring HTTPS.

**Usage:**

```bash
./setup-backend.sh [--with-ssl]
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

### `set-env.sh`

This script sets environment variables for the backend service.

**Usage:**

```bash
./set-env.sh
```

### `update-mock-data.sh`

This script updates the mock data in the tokenService.ts file.

**Usage:**

```bash
./update-mock-data.sh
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
- `MORALIS_API_KEY`: API key for Moralis

## CORS Configuration

The backend is configured to allow requests from all origins. If you need to restrict this, modify the CORS configuration in `src/server.ts`.

## Files

- `backend.pem`: Private key file for SSH access to the EC2 instance
- `deploy.ps1`: PowerShell script for deploying from Windows
- `deploy.sh`: Bash script for deploying from Linux/Mac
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
