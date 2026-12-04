# Sestavi plugin a nainstaluje ho do Tabby (%APPDATA%\tabby\plugins\node_modules).
# Po instalaci Tabby restartuj.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not (Test-Path node_modules)) { npm install --legacy-peer-deps --no-audit --no-fund }
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Build selhal' }

$target = Join-Path $env:APPDATA 'tabby\plugins\node_modules\tabby-places-manager'
New-Item -ItemType Directory -Force $target | Out-Null
Copy-Item package.json $target -Force
if (Test-Path (Join-Path $target 'dist')) { Remove-Item (Join-Path $target 'dist') -Recurse -Force }
Copy-Item dist $target -Recurse -Force

Write-Host "Nainstalovano do $target - restartuj Tabby." -ForegroundColor Green
