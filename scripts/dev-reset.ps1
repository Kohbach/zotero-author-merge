# Resets the test database to the backup in dev\backup (Zotero must not be running).
# Back up the current state instead: .\scripts\dev-reset.ps1 -Save
param(
	[switch] $Save
)
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$data = Join-Path $root 'dev\data'
$backup = Join-Path $root 'dev\backup'

if (Get-Process zotero -ErrorAction SilentlyContinue) { throw 'Zotero is still running. Please quit it first.' }

if ($Save) {
	New-Item -ItemType Directory -Force $backup | Out-Null
	Get-ChildItem $backup -Filter 'zotero.sqlite*' | ForEach-Object { Remove-Item $_.FullName }
	Copy-Item (Join-Path $data 'zotero.sqlite*') $backup
	Write-Output "Backed up to $backup"
	return
}

if (-not (Test-Path (Join-Path $backup 'zotero.sqlite'))) { throw "No backup in $backup" }
Get-ChildItem $data -Filter 'zotero.sqlite*' | ForEach-Object { Remove-Item $_.FullName }
Copy-Item (Join-Path $backup 'zotero.sqlite*') $data
Write-Output "Test database restored from $backup"
