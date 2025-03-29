# API Verification Script
# This script tests the token API endpoints to ensure they are returning real data

Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "Verifying API Endpoints" -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan

function Test-Endpoint {
    param (
        [string]$Name,
        [string]$Url
    )
    
    Write-Host "`nTesting $Name endpoint: $Url" -ForegroundColor Yellow
    
    try {
        $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -Headers @{
            "Accept"     = "application/json"
            "User-Agent" = "TokenAPIVerifier/1.0"
            "Origin"     = "https://models.alpacanetwork.ai"
            "Referer"    = "https://models.alpacanetwork.ai/"
        }
        
        Write-Host "Status: $($response.StatusCode) $($response.StatusDescription)" -ForegroundColor Green
        
        # Print headers
        Write-Host "Response Headers:" -ForegroundColor Gray
        $response.Headers | ForEach-Object {
            foreach ($key in $_.Keys) {
                Write-Host "  $key`: $($_.Item($key))" -ForegroundColor Gray
            }
        }
        
        # Parse the response body as JSON
        $content = $response.Content | ConvertFrom-Json
        
        if ($content -is [Array]) {
            Write-Host "Data type: Array with $($content.Length) items" -ForegroundColor Green
            
            if ($content.Length -gt 0) {
                # Print first item details
                $firstItem = $content[0]
                Write-Host "First token:" -ForegroundColor Green
                Write-Host "  Token: $($firstItem.Token)" -ForegroundColor Green
                Write-Host "  MarketCap: $($firstItem.MarketCap)" -ForegroundColor Green
                Write-Host "  contractAddress: $($firstItem.contractAddress)" -ForegroundColor Green
                
                # Check if this is real data or dummy data
                if ($firstItem.MarketCap -match "^\$\d+\.\d+K$" -and $firstItem.contractAddress -match "^0x[a-fA-F0-9]{40}$") {
                    Write-Host "✅ Verification PASSED - This appears to be REAL blockchain data" -ForegroundColor Green
                }
                else {
                    Write-Host "❌ Verification FAILED - This appears to be DUMMY data" -ForegroundColor Red
                    Write-Host "MarketCap format: $($firstItem.MarketCap)" -ForegroundColor Red
                    Write-Host "Address format: $($firstItem.contractAddress)" -ForegroundColor Red
                }
            }
        }
        else {
            Write-Host "❌ Verification FAILED - Response is not an array" -ForegroundColor Red
            Write-Host ($content | ConvertTo-Json) -ForegroundColor Red
        }
    }
    catch {
        Write-Host "❌ Error fetching endpoint: $_" -ForegroundColor Red
        Write-Host "StatusCode: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
        
        try {
            $errorContent = $_.Exception.Response.GetResponseStream()
            $reader = New-Object System.IO.StreamReader($errorContent)
            $errorContent.Position = 0
            $responseBody = $reader.ReadToEnd()
            Write-Host "Response body: $responseBody" -ForegroundColor Red
        }
        catch {
            Write-Host "Could not read error response body: $_" -ForegroundColor Red
        }
    }
}

# Test the backend API directly
Test-Endpoint -Name "Backend Direct" -Url "https://backend.alpacanetwork.ai/api/tokens"

# Test the frontend proxy API
Test-Endpoint -Name "Frontend Proxy" -Url "https://models.alpacanetwork.ai/api/proxy/tokens"

Write-Host "`n======================================================" -ForegroundColor Cyan
Write-Host "API Verification Complete" -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan

Write-Host "`nIf the Frontend Proxy is showing dummy data but the Backend Direct is showing real data:"
Write-Host "1. Deploy the updated proxy code to Vercel"
Write-Host "2. Run the following commands to deploy:"
Write-Host "   cd web"
Write-Host "   npx vercel --prod"
Write-Host "`nIf both endpoints show dummy data, the backend might need to be restarted:"
Write-Host "   ./deploy-tools/redeploy-backend.ps1" 