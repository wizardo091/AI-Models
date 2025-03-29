# Check for dummy data in proxy routes and fix if needed
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$ROOT_DIR = Split-Path -Parent $SCRIPT_DIR
$WEB_DIR = Join-Path $ROOT_DIR "web"
$PROXY_DIR = Join-Path $WEB_DIR "app\api\proxy"

Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "Checking for dummy data in proxy routes" -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan

# Check all proxy routes for mock/dummy data
$foundMockData = $false
$mockDataFiles = @()
$searchTerms = @("getMockTokens", "MOCK_TOKENS", "mock token data", "fallback")

Get-ChildItem -Path $PROXY_DIR -Recurse -Include "*.ts" | ForEach-Object {
    $file = $_
    $fileContent = Get-Content $file.FullName
    $fileContentString = $fileContent -join "`n"
    
    foreach ($term in $searchTerms) {
        if ($fileContentString -match $term) {
            Write-Host "Found dummy data in: $($file.FullName)" -ForegroundColor Yellow
            $foundMockData = $true
            $mockDataFiles += $file.FullName
            break
        }
    }
}

if (-not $foundMockData) {
    Write-Host "No dummy data found in proxy routes." -ForegroundColor Green
    Write-Host "The issue might be related to caching. Let's ensure all cache headers are properly set." -ForegroundColor Green
}
else {
    Write-Host "Found $($mockDataFiles.Count) files with dummy data." -ForegroundColor Yellow
    
    foreach ($file in $mockDataFiles) {
        Write-Host "Fixing file: $file" -ForegroundColor Cyan
        $content = Get-Content $file
        $contentString = $content -join "`n"
        
        # Remove mock data arrays
        $contentString = $contentString -replace "(?s)// Mock.*?\];", ""
        
        # Remove functions that return mock data
        $contentString = $contentString -replace "(?s)const getMockTokens.*?\};", ""
        
        # Replace fallback to mock data with error responses
        $contentString = $contentString -replace "(?s)// If the path is.*?mock.*?\}\);", "return NextResponse.json({ error: 'Failed to fetch data from backend' }, { status: 502, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Cache-Control': 'no-store' } });"
        
        # Replace cache headers with no-cache
        $contentString = $contentString -replace "'Cache-Control': 'public.*?'", "'Cache-Control': 'no-cache, no-store, must-revalidate'"
        
        # Add Pragma and Expires headers
        $contentString = $contentString -replace "'Cache-Control': 'no-cache, no-store, must-revalidate'", "'Cache-Control': 'no-cache, no-store, must-revalidate', 'Pragma': 'no-cache', 'Expires': '0'"
        
        # Save changes
        Set-Content -Path $file -Value $contentString
        Write-Host "Fixed file: $file" -ForegroundColor Green
    }
    
    Write-Host "All dummy data has been removed from proxy routes." -ForegroundColor Green
}

Write-Host "`nTo deploy these changes, run the following commands:" -ForegroundColor Cyan
Write-Host "cd $WEB_DIR" -ForegroundColor Yellow
Write-Host "npx vercel --prod" -ForegroundColor Yellow

Write-Host "`nIf you need to debug further, try these commands:" -ForegroundColor Cyan
Write-Host "curl -v https://models.alpacanetwork.ai/api/proxy/tokens" -ForegroundColor Yellow
Write-Host "curl -v https://backend.alpacanetwork.ai/api/tokens" -ForegroundColor Yellow 