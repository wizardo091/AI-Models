###############################################################
# MongoDB Data Wipe Script
# This script connects to the EC2 instance and wipes MongoDB data
###############################################################

# Configuration
$EC2_INSTANCE = "ec2-51-20-107-223.eu-north-1.compute.amazonaws.com"
$SSH_KEY = "backend.pem"
$SSH_USER = "ec2-user"
$SSH_PORT = 22
$SSH_OPTIONS = "-o ConnectTimeout=30 -o ServerAliveInterval=60 -o ServerAliveCountMax=3"

# Remote script for wiping MongoDB data
$remoteScript = @'
#!/bin/bash
echo "===== Starting MongoDB Data Wipe ====="
echo "Started at $(date)"

# Stop all Node.js processes first to clear memory caches
echo "Stopping Node.js processes..."
pm2 delete all || true
sleep 2

# Kill any remaining Node.js processes
echo "Killing any remaining Node.js processes..."
sudo pkill -f node || true
sleep 2

# Stop MongoDB service
echo "Stopping MongoDB service..."
sudo systemctl stop mongod
sleep 2

# Wipe MongoDB data and indexes
echo "Wiping MongoDB data and indexes..."
sudo rm -rf /var/lib/mongodb/*
sudo rm -rf /var/log/mongodb/*
sudo rm -rf /var/lib/mongodb/journal/*
sudo rm -rf /var/lib/mongodb/diagnostic.data/*
sudo rm -rf /var/lib/mongodb/configdb/*
sleep 2

# Clear MongoDB journal
echo "Clearing MongoDB journal..."
sudo mkdir -p /var/lib/mongodb/journal
sudo chown -R mongod:mongod /var/lib/mongodb/journal
sleep 2

# Start MongoDB service
echo "Starting MongoDB service..."
sudo systemctl start mongod
sleep 3

# Verify MongoDB is running
if sudo systemctl is-active --quiet mongod; then
    echo "MongoDB service is running"
    
    # Drop all databases using mongosh if available, otherwise use mongodump
    echo "Dropping all databases..."
    if command -v mongosh &> /dev/null; then
        echo "Using mongosh to drop databases..."
        mongosh --eval "db.adminCommand('listDatabases').databases.forEach(function(d) { if (d.name != 'admin' && d.name != 'local') { db.getSiblingDB(d.name).dropDatabase(); } });"
    elif command -v mongodump &> /dev/null; then
        echo "Using mongodump to drop databases..."
        # Get list of databases
        DBS=$(mongodump --listDatabases | grep -E "^[a-zA-Z0-9_]+" | grep -v "admin" | grep -v "local" | awk '{print $1}')
        for db in $DBS; do
            echo "Dropping database: $db"
            mongodump --db "$db" --drop
        done
    else
        echo "Warning: Neither mongosh nor mongodump found. Using direct file removal..."
        # Additional cleanup of any remaining database files
        sudo rm -rf /var/lib/mongodb/*.bson
        sudo rm -rf /var/lib/mongodb/*.metadata.json
    fi
    
    # Clear MongoDB cache
    echo "Clearing MongoDB cache..."
    sudo sync
    sudo echo 3 | sudo tee /proc/sys/vm/drop_caches
else
    echo "Error: MongoDB failed to start!"
    exit 1
fi

# Clear any remaining Node.js process caches
echo "Clearing Node.js process caches..."
sudo pkill -f node || true
sleep 2

# Clear system cache
echo "Clearing system cache..."
sudo sync
sudo echo 3 | sudo tee /proc/sys/vm/drop_caches

# Clear PM2 logs and dump
echo "Clearing PM2 logs and dump..."
pm2 flush || true
pm2 save --force || true
rm -rf ~/.pm2/logs/* || true
rm -rf ~/.pm2/dump.pm2 || true

# Clear Node.js cache directories
echo "Clearing Node.js cache directories..."
rm -rf ~/backend/node_modules/.cache || true
rm -rf ~/backend/dist || true

# Clear environment variables from PM2
echo "Clearing environment variables from PM2..."
pm2 unstartup || true
pm2 startup || true

echo "===== MongoDB Data Wipe Completed ====="
echo "Completed at $(date)"
'@ -replace "`r`n", "`n"

function Test-SSHKey {
    Write-Host "Validating SSH key..." -ForegroundColor Cyan
    $keyPath = Join-Path $PSScriptRoot $SSH_KEY
    Write-Host "  > Checking key at: $keyPath" -NoNewline
    
    if (-not (Test-Path $keyPath)) {
        Write-Host "`r  - SSH key file not found at: $keyPath" -ForegroundColor Red
        return $false
    }
    
    Write-Host "`r  + SSH key file found" -ForegroundColor Green
    return $true
}

function Test-SSHConnection {
    Write-Host "Testing SSH connection..." -ForegroundColor Cyan
    
    if (-not (Test-SSHKey)) {
        return $false
    }
    
    $keyPath = Join-Path $PSScriptRoot $SSH_KEY
    Write-Host "  > Using key file: $keyPath" -ForegroundColor Gray
    Write-Host "  > Connecting to: ${SSH_USER}@${EC2_INSTANCE}" -ForegroundColor Gray
    
    try {
        Write-Host "  > Attempting SSH connection..." -NoNewline
        $testResult = ssh -i "$keyPath" "${SSH_USER}@${EC2_INSTANCE}" "echo 'SSH connection successful'" 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "`r  + SSH connection test successful" -ForegroundColor Green
            return $true
        }
        else {
            Write-Host "`r  - SSH connection test failed" -ForegroundColor Red
            Write-Host "    Error: $testResult" -ForegroundColor Red
            return $false
        }
    }
    catch {
        Write-Host "`r  - SSH connection test failed with exception" -ForegroundColor Red
        Write-Host "    Error: $_" -ForegroundColor Red
        return $false
    }
}

function Wipe-MongoDB {
    Write-Host "Wiping MongoDB data..." -ForegroundColor Cyan
    
    # Test SSH connection first
    if (-not (Test-SSHConnection)) {
        throw "SSH connection test failed. Please check your network connection and EC2 instance status."
    }
    
    # Execute remote script
    Write-Host "`nExecuting remote wipe script..." -ForegroundColor Cyan
    $keyPath = Join-Path $PSScriptRoot $SSH_KEY
    $scriptResult = $remoteScript | ssh -i "$keyPath" "${SSH_USER}@${EC2_INSTANCE}" "bash -s"
    Write-Host $scriptResult

    if ($LASTEXITCODE -ne 0) {
        Write-Host "Operation failed with exit code $LASTEXITCODE" -ForegroundColor Red
        Write-Host "Error output:" -ForegroundColor Red
        Write-Host $scriptResult -ForegroundColor Red
        throw "Operation failed"
    }

    Write-Host "MongoDB data wipe completed successfully" -ForegroundColor Green
    Write-Host "Please use the unified deploy script to restart the backend services" -ForegroundColor Yellow
}

# Main execution
Write-Host "===== MongoDB Data Wipe Script =====" -ForegroundColor Cyan

# Confirm with user before proceeding
$confirmation = Read-Host "WARNING: This will delete ALL data in MongoDB. Are you sure you want to continue? (y/N)"
if ($confirmation -ne 'y') {
    Write-Host "Operation cancelled by user" -ForegroundColor Yellow
    exit
}

Wipe-MongoDB

Write-Host "===== Script Execution Completed =====" -ForegroundColor Cyan 