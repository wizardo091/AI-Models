Write-Host "======================================================" -ForegroundColor Green
Write-Host "Verifying UDF API Endpoints on backend.alpacanetwork.ai" -ForegroundColor Green
Write-Host "======================================================" -ForegroundColor Green

# Define the base URLs
$backendDirectUrl = "https://backend.alpacanetwork.ai"
$frontendProxyUrl = "https://models.alpacanetwork.ai/api/proxy"

# Test UDF health endpoint
Write-Host "`nTesting UDF Health Endpoint..." -ForegroundColor Cyan
try {
    $healthResponse = Invoke-WebRequest -Uri "$backendDirectUrl/api/udf/health" -ErrorAction Stop
    Write-Host "Status Code: $($healthResponse.StatusCode)" -ForegroundColor Green
    Write-Host "Response: $($healthResponse.Content)" -ForegroundColor White
}
catch {
    Write-Host "Error accessing UDF Health Endpoint: $_" -ForegroundColor Red
    Write-Host "Status Code: $($_.Exception.Response.StatusCode)" -ForegroundColor Red
}

# Test UDF Config endpoint
Write-Host "`nTesting UDF Config Endpoint..." -ForegroundColor Cyan
try {
    $configResponse = Invoke-WebRequest -Uri "$backendDirectUrl/api/udf/config" -ErrorAction Stop
    Write-Host "Status Code: $($configResponse.StatusCode)" -ForegroundColor Green
    Write-Host "Response: $($configResponse.Content)" -ForegroundColor White
}
catch {
    Write-Host "Error accessing UDF Config Endpoint: $_" -ForegroundColor Red
    Write-Host "Status Code: $($_.Exception.Response.StatusCode)" -ForegroundColor Red
}

# Test UDF Symbols endpoint
Write-Host "`nTesting UDF Symbols Endpoint..." -ForegroundColor Cyan
try {
    $symbolsResponse = Invoke-WebRequest -Uri "$backendDirectUrl/api/udf/symbols?symbol=MISTRAL" -ErrorAction Stop
    Write-Host "Status Code: $($symbolsResponse.StatusCode)" -ForegroundColor Green
    Write-Host "Response: $($symbolsResponse.Content)" -ForegroundColor White
}
catch {
    Write-Host "Error accessing UDF Symbols Endpoint: $_" -ForegroundColor Red
    Write-Host "Status Code: $($_.Exception.Response.StatusCode)" -ForegroundColor Red
}

# Test UDF History endpoint
Write-Host "`nTesting UDF History Endpoint..." -ForegroundColor Cyan
try {
    $historyUrl = "$backendDirectUrl/api/udf/history?symbol=MISTRAL&resolution=D&from=1609459200&to=1614556800"
    $historyResponse = Invoke-WebRequest -Uri $historyUrl -ErrorAction Stop
    Write-Host "Status Code: $($historyResponse.StatusCode)" -ForegroundColor Green
    Write-Host "Response: $($historyResponse.Content)" -ForegroundColor White
}
catch {
    Write-Host "Error accessing UDF History Endpoint: $_" -ForegroundColor Red
    Write-Host "Status Code: $($_.Exception.Response.StatusCode)" -ForegroundColor Red
}

Write-Host "`nAPI Verification Complete" -ForegroundColor Green 