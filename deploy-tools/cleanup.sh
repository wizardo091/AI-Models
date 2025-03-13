#!/bin/bash

# This script cleans up sensitive files and temporary scripts before committing

# Remove private keys
echo "Removing private keys..."
rm -f deploy-tools/backend.pem

# Remove temporary fix scripts that are no longer needed
echo "Removing temporary fix scripts..."
rm -f deploy-tools/fix-env.js
rm -f deploy-tools/fix-abi.sh
rm -f deploy-tools/update-mock-data.sh
rm -f deploy-tools/update-cors.sh
rm -f deploy-tools/set-env.sh
rm -f deploy-tools/temp.env

# Keep ecosystem.config.js but remove sensitive values
echo "Sanitizing ecosystem.config.js..."
sed -i 's/MORALIS_API_KEY: ".*"/MORALIS_API_KEY: "YOUR_MORALIS_API_KEY"/g' deploy-tools/ecosystem.config.js

echo "Cleanup complete. You can now safely commit your changes." 