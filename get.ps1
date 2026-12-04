# Installs the latest release of tabby-places-manager into Tabby (Windows).
#   irm https://raw.githubusercontent.com/Fires04/FireTabbyManager/main/get.ps1 | iex
# Portable Tabby or another location: set $env:TABBY_PLUGINS_DIR to the "plugins" folder first.
# Restart Tabby afterwards.
$ErrorActionPreference = 'Stop'
$url = 'https://github.com/Fires04/FireTabbyManager/releases/latest/download/tabby-places-manager.zip'

$plugins = $env:TABBY_PLUGINS_DIR
if (-not $plugins) { $plugins = Join-Path $env:APPDATA 'tabby\plugins' }
$target = Join-Path $plugins 'node_modules\tabby-places-manager'

$tmp = Join-Path ([IO.Path]::GetTempPath()) ('tabby-places-manager-' + [Guid]::NewGuid())
New-Item -ItemType Directory -Force $tmp | Out-Null
try {
    $zip = Join-Path $tmp 'plugin.zip'
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
    Expand-Archive -Path $zip -DestinationPath (Join-Path $tmp 'x')
    if (Test-Path $target) { Remove-Item $target -Recurse -Force }
    New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
    Move-Item (Join-Path $tmp 'x') $target
    Write-Host "tabby-places-manager installed to $target - restart Tabby." -ForegroundColor Green
} finally {
    Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
