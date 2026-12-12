# Loads the plugin directly from src into a Zotero profile (development mode).
# Quit Zotero first. Example:
#   .\scripts\dev-link.ps1 -ProfilePath "$env:APPDATA\Zotero\Zotero\Profiles\abcd1234.dev"
param(
	[Parameter(Mandatory)] [string] $ProfilePath
)
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $root 'src'
$id = (Get-Content (Join-Path $src 'manifest.json') -Raw | ConvertFrom-Json).applications.zotero.id

if (-not (Test-Path $ProfilePath -PathType Container)) {
	throw "Profile folder not found: $ProfilePath"
}
if (Get-Process zotero -ErrorAction SilentlyContinue) {
	throw 'Zotero is still running. Please quit it first.'
}

# Proxy file: file name = plugin ID, content = path to the source folder.
$extensions = Join-Path $ProfilePath 'extensions'
New-Item -ItemType Directory -Force $extensions | Out-Null
Set-Content -Path (Join-Path $extensions $id) -Value $src -NoNewline -Encoding utf8NoBOM
Write-Output "Linked: $id -> $src"

# Zotero only rescans extensions if these entries are missing.
# A fresh profile has no prefs.js yet; then there is nothing to do.
$prefs = Join-Path $ProfilePath 'prefs.js'
if (Test-Path $prefs) {
	Copy-Item $prefs "$prefs.bak" -Force
	(Get-Content $prefs) |
		Where-Object { $_ -notmatch 'extensions\.lastAppBuildId|extensions\.lastAppVersion' } |
		Set-Content $prefs -Encoding utf8NoBOM
	Write-Output "Backup of prefs.js: $prefs.bak"
}
Write-Output 'Start Zotero with: zotero.exe -P <profile name> -ZoteroDebugText -jsconsole -purgecaches'
