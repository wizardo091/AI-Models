# Configuration
$EC2_HOST = "ec2-51-20-108-61.eu-north-1.compute.amazonaws.com"
$EC2_USER = "ec2-user"
$KEY_FILE = "backend.pem"
$BACKEND_DIR = "..\backend"
$WEB_ABI_DIR = "..\web\abi"
$REMOTE_DIR = "/home/ec2-user/paca-models-backend"
$TEMP_DEPLOY_DIR = "temp-deploy"

# Check if BASESCAN_API_KEY is set
if (-not $env:BASESCAN_API_KEY) {
  Write-Host "Error: BASESCAN_API_KEY environment variable is not set" -ForegroundColor Red
  Write-Host "Please set it before running this script: `$env:BASESCAN_API_KEY = 'your_api_key'" -ForegroundColor Red
  exit 1
}

# Create a temporary deployment directory
Write-Host "Creating deployment package..."
New-Item -Path $TEMP_DEPLOY_DIR -ItemType Directory -Force | Out-Null
Copy-Item -Path "$BACKEND_DIR\*" -Destination "$TEMP_DEPLOY_DIR\" -Recurse -Force
Copy-Item -Path "$BACKEND_DIR\.env" -Destination "$TEMP_DEPLOY_DIR\" -Force

# Create abi directory in the deployment package
New-Item -Path "$TEMP_DEPLOY_DIR\abi" -ItemType Directory -Force | Out-Null
Copy-Item -Path "$WEB_ABI_DIR\*" -Destination "$TEMP_DEPLOY_DIR\abi\" -Force

# Remove node_modules and other unnecessary files
if (Test-Path "$TEMP_DEPLOY_DIR\node_modules") {
  Remove-Item -Path "$TEMP_DEPLOY_DIR\node_modules" -Recurse -Force
}
if (Test-Path "$TEMP_DEPLOY_DIR\dist") {
  Remove-Item -Path "$TEMP_DEPLOY_DIR\dist" -Recurse -Force
}

# Modify package.json to remove the postinstall script
$packageJsonPath = "$TEMP_DEPLOY_DIR\package.json"
$packageJson = Get-Content $packageJsonPath -Raw | ConvertFrom-Json
$packageJson.scripts.PSObject.Properties.Remove('postinstall')
$packageJson | ConvertTo-Json -Depth 10 | Set-Content $packageJsonPath

# Fix the path to the ABI files in tokenService.ts
$tokenServicePath = "$TEMP_DEPLOY_DIR\src\services\tokenService.ts"
$tokenServiceContent = Get-Content $tokenServicePath -Raw
$tokenServiceContent = $tokenServiceContent -replace "../../../web/abi/Bonding.json", "../../abi/Bonding.json"
$tokenServiceContent = $tokenServiceContent -replace "../../../web/abi/FERC20.json", "../../abi/FERC20.json"
$tokenServiceContent | Set-Content $tokenServicePath

# Create a modified tsconfig.json file that fixes the path issues
$tsConfigContent = @"
{
  "compilerOptions": {
    "target": "es2016",
    "module": "commonjs",
    "rootDir": "./",
    "outDir": "./dist",
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*", "abi/**/*"],
  "exclude": ["node_modules", "dist"]
}
"@

$tsConfigContent | Set-Content "$TEMP_DEPLOY_DIR\tsconfig.json"

# Create the remote directory on the EC2 instance
Write-Host "Creating remote directory..."
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" "mkdir -p $REMOTE_DIR"

# Transfer the files to the EC2 instance
Write-Host "Transferring files to EC2 instance..."
scp -i $KEY_FILE -r "$TEMP_DEPLOY_DIR\*" "$EC2_USER@$EC2_HOST`:$REMOTE_DIR/"

# Update environment variables in the .env file
Write-Host "Updating environment variables..."
$sshEnvCommand = "echo 'BASESCAN_API_KEY=$($env:BASESCAN_API_KEY)' >> $REMOTE_DIR/.env"
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $sshEnvCommand

# Install dependencies and build the backend on the EC2 instance
Write-Host "Setting up the backend on the EC2 instance..."
$setupCommand = @'
cd $REMOTE_DIR && 
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.3/install.sh | bash && 
export NVM_DIR="$HOME/.nvm" && 
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh" && 
nvm install 16 && 
cd $REMOTE_DIR && 
npm install && 
npm run build && 
echo 'Setting up PM2 for process management...' && 
npm install -g pm2 && 
sudo env PATH=$PATH:/home/ec2-user/.nvm/versions/node/v16.20.2/bin /home/ec2-user/.nvm/versions/node/v16.20.2/lib/node_modules/pm2/bin/pm2 startup systemd -u ec2-user --hp /home/ec2-user && 
cd $REMOTE_DIR && 
pm2 start dist/src/server.js --name paca-backend && 
pm2 save
'@

$setupCommand = $setupCommand.Replace('$REMOTE_DIR', $REMOTE_DIR)
ssh -i $KEY_FILE "$EC2_USER@$EC2_HOST" $setupCommand

# Clean up
Write-Host "Cleaning up..."
Remove-Item -Path $TEMP_DEPLOY_DIR -Recurse -Force

Write-Host "Deployment completed successfully!" 