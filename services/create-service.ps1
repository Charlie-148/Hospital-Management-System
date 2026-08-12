param(
    [Parameter(Mandatory=$true)]
    [string]$ServiceName
)

$Template = ".\service-template"
$Destination = ".\$ServiceName"

if (Test-Path $Destination) {
    Write-Host "❌ Service '$ServiceName' already exists." -ForegroundColor Red
    exit
}

Write-Host "📦 Creating $ServiceName..."

Copy-Item $Template $Destination -Recurse

Rename-Item "$Destination\.env.example" ".env"

(Get-Content "$Destination\package.json") `
-replace '"name":\s*".*?"', "`"name`": `"$ServiceName`"" |
Set-Content "$Destination\package.json"

(Get-Content "$Destination\.env") `
-replace 'SERVICE_NAME=.*', "SERVICE_NAME=$ServiceName" |
Set-Content "$Destination\.env"

Write-Host "✅ $ServiceName created successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "Next:"
Write-Host "cd $ServiceName"
Write-Host "npm install"
Write-Host "npm run dev"