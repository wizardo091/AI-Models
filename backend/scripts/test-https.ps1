Add-Type -AssemblyName System.Net.Http

$handler = New-Object System.Net.Http.HttpClientHandler
$handler.ServerCertificateCustomValidationCallback = { $true }

$client = New-Object System.Net.Http.HttpClient($handler)

try {
    Write-Host "Attempting to connect to https://localhost:3001/health..."
    $response = $client.GetAsync("https://localhost:3001/health").Result
    Write-Host "Response Status: $($response.StatusCode)"
    
    if ($response.IsSuccessStatusCode) {
        $content = $response.Content.ReadAsStringAsync().Result
        Write-Host "Response Content: $content"
    }
    else {
        Write-Host "Error: $($response.StatusCode) - $($response.ReasonPhrase)"
    }
}
catch {
    Write-Host "Exception occurred:"
    Write-Host $_.Exception.Message
    Write-Host "Stack trace:"
    Write-Host $_.Exception.StackTrace
} 