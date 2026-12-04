# Builds the plugin and packs release/tabby-places-manager.zip
# (package.json + dist + README + LICENSE) for a GitHub release.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

if (-not (Test-Path node_modules)) { npm install --legacy-peer-deps --no-audit --no-fund }
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }

$out = Join-Path $root 'release'
$stage = Join-Path $out 'tabby-places-manager'
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Force $stage | Out-Null
Copy-Item package.json, README.md, LICENSE $stage
Copy-Item dist $stage -Recurse

# Compress-Archive in Windows PowerShell writes "dist\index.js" entry names, which break on Linux/macOS,
# so build the zip with forward slashes ourselves.
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$zip = Join-Path $out 'tabby-places-manager.zip'
$archive = [IO.Compression.ZipFile]::Open($zip, 'Create')
try {
    Get-ChildItem $stage -Recurse -File | ForEach-Object {
        $name = $_.FullName.Substring($stage.Length + 1).Replace([IO.Path]::DirectorySeparatorChar, '/')
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, $name) | Out-Null
    }
} finally {
    $archive.Dispose()
}
Write-Host "Packed $zip"
