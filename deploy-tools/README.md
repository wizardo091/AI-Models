# Deployment Tools

This directory contains scripts and configuration files for deploying the backend to AWS EC2.

## Setup

1. Copy `ecosystem.config.example.js` to `ecosystem.config.js` and fill in your actual values.
2. Make sure you have the private key (`backend.pem`) for SSH access to the EC2 instance.

## Deployment Process

### Initial Deployment

1. Run `deploy.sh` (Linux/Mac) or `deploy.ps1` (Windows) to deploy the backend to EC2.
2. The script will:
   - Copy the backend code to the EC2 instance
   - Install dependencies
   - Build the project
   - Start the backend using PM2

### Updating the Backend

1. Make your changes to the backend code.
2. Run `deploy.sh` or `deploy.ps1` to update the backend on EC2.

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

## Troubleshooting

### ABI Path Issues

If you encounter issues with ABI paths, run the `fix-abi.sh` script on the EC2 instance:

```bash
ssh -i backend.pem ec2-user@your-ec2-instance "cd /home/ec2-user/paca-models-backend && bash fix-abi.sh"
```

### Environment Variable Issues

If environment variables are not being set correctly, check the PM2 ecosystem configuration:

```bash
ssh -i backend.pem ec2-user@your-ec2-instance "pm2 env 0"
```

### CORS Issues

If you encounter CORS issues, run the `update-cors.sh` script on the EC2 instance:

```bash
ssh -i backend.pem ec2-user@your-ec2-instance "cd /home/ec2-user/paca-models-backend && bash update-cors.sh"
```

## Files

- `backend.pem`: Private key file for SSH access to the EC2 instance
- `deploy.ps1`: PowerShell script for deploying from Windows
- `deploy.sh`: Bash script for deploying from Linux/Mac
- `.gitignore`: Prevents sensitive files like private keys from being committed to the repository

## Security Considerations

- The `backend.pem` file contains your private key and should never be committed to the repository
- The `.gitignore` file is configured to prevent `.pem`, `.ppk`, and `.key` files from being committed
- For additional security, consider storing your private key outside the project directory and updating the scripts to reference it
- Ensure your private key file has appropriate permissions (readable only by you)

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
