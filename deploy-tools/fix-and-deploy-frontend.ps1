# Fix proxy routes and deploy frontend
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$ROOT_DIR = Split-Path -Parent $SCRIPT_DIR
$WEB_DIR = Join-Path $ROOT_DIR "web"

Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "Fixing proxy routes and deploying frontend" -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan

# Navigate to web directory
Set-Location $WEB_DIR

# Verify that we have the frontend code
if (-not (Test-Path (Join-Path $WEB_DIR "app\api\proxy\tokens\route.ts"))) {
    Write-Host "Error: Frontend code not found at expected location" -ForegroundColor Red
    exit 1
}

Write-Host "Deploying to Vercel..." -ForegroundColor Green

# Deploy to Vercel
npx vercel --prod

Write-Host "Deployment initiated!" -ForegroundColor Green
Write-Host "Waiting 2 minutes for deployment to complete..." -ForegroundColor Yellow

# Wait for deployment to complete (typically takes 1-2 minutes)
Start-Sleep -Seconds 120

Write-Host "Verifying frontend API after deployment..." -ForegroundColor Green

# Run the verification script
& (Join-Path $SCRIPT_DIR "verify-api.ps1")

Write-Host "`nImportant Notes:" -ForegroundColor Cyan
Write-Host "1. If verification failed, there might be caching issues at the CDN level." -ForegroundColor Yellow
Write-Host "2. You can purge the CDN cache in the Cloudflare dashboard." -ForegroundColor Yellow
Write-Host "3. Try accessing the site in a private/incognito window to bypass browser cache." -ForegroundColor Yellow 