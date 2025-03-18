#!/bin/bash

# This script cleans up the deployment tools directory by removing unnecessary files

# Exit on error
set -e

# Change to the script directory
cd "$(dirname "$0")"

echo "Cleaning up deployment tools directory..."

# List of files to remove
FILES_TO_REMOVE=(
  "setup-https.sh"
  "setup-https-al2023.sh"
  "fix-nginx-config.sh"
  "get-ssl-cert.sh"
  "open-ports.sh"
  "setup-self-signed-ssl.sh"
  "fix-abi.sh"
  "update-cors.sh"
)

# Remove files
for file in "${FILES_TO_REMOVE[@]}"; do
  if [ -f "$file" ]; then
    echo "Removing $file..."
    rm "$file"
  fi
done

# Check for sensitive files
SENSITIVE_FILES=(
  "*.pem"
  "*.ppk"
  "*.key"
  "*.crt"
)

echo "Checking for sensitive files..."
for pattern in "${SENSITIVE_FILES[@]}"; do
  files=$(ls $pattern 2>/dev/null || true)
  if [ -n "$files" ]; then
    echo "WARNING: Found sensitive files matching pattern $pattern:"
    echo "$files"
    echo "These files should be kept secure and not committed to the repository."
    echo "Consider moving them to a secure location outside the project directory."
  fi
done

echo "Cleanup complete!"
echo "The consolidated setup-backend.sh script now includes all necessary functionality."
echo "Please review the README.md file for updated deployment instructions." 