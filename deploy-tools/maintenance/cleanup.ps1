# This script cleans up sensitive files and temporary scripts before committing

# Remove private keys
Write-Host "Removing private keys..."
Remove-Item -Path "backend.pem" -Force -ErrorAction SilentlyContinue

# Remove temporary fix scripts that are no longer needed
Write-Host "Removing temporary fix scripts..."
Remove-Item -Path "fix-env.js" -Force -ErrorAction SilentlyContinue
Remove-Item -Path "fix-abi.sh" -Force -ErrorAction SilentlyContinue
Remove-Item -Path "update-mock-data.sh" -Force -ErrorAction SilentlyContinue
Remove-Item -Path "update-cors.sh" -Force -ErrorAction SilentlyContinue
Remove-Item -Path "set-env.sh" -Force -ErrorAction SilentlyContinue
Remove-Item -Path "temp.env" -Force -ErrorAction SilentlyContinue

# Keep ecosystem.config.js but remove sensitive values
Write-Host "Sanitizing ecosystem.config.js..."
$content = Get-Content -Path "ecosystem.config.js" -Raw
$content = $content -replace 'BASESCAN_API_KEY: ".*"', 'BASESCAN_API_KEY: "YOUR_BASESCAN_API_KEY"'
$content = $content -replace 'BONDING_CONTRACT_ADDRESS: ".*"', 'BONDING_CONTRACT_ADDRESS: "YOUR_BONDING_CONTRACT_ADDRESS"'
$content = $content -replace 'TOKEN_ADDRESS: ".*"', 'TOKEN_ADDRESS: "YOUR_TOKEN_ADDRESS"'
Set-Content -Path "ecosystem.config.js" -Value $content

Write-Host "Cleanup complete. You can now safely commit your changes." 