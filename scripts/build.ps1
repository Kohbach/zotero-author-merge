# Packs the src folder as build\author-merge-<version>.xpi and writes
# build\updates.json, which Zotero checks for updates.
# Runs on PowerShell 7 on Windows and Linux (GitHub Actions).
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $root 'src'
$out = Join-Path $root 'build'

$manifest = Get-Content (Join-Path $src 'manifest.json') -Raw | ConvertFrom-Json
$version = $manifest.version
$zotero = $manifest.applications.zotero
$name = "author-merge-$version.xpi"
$xpi = Join-Path $out $name

New-Item -ItemType Directory -Force $out | Out-Null
if (Test-Path $xpi) { Remove-Item $xpi -Confirm:$false }

# ZipFile (.NET) writes paths with “/”, as Zotero expects.
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($src, $xpi)
Write-Output "Built: $xpi"

# The update file is attached to every release. update_url in the manifest
# points to the latest release, the download link to exactly this version.
$repo = $manifest.homepage_url -replace '/+$', ''
$hash = (Get-FileHash $xpi -Algorithm SHA256).Hash.ToLowerInvariant()
$updates = [ordered]@{
	addons = [ordered]@{
		$zotero.id = [ordered]@{
			updates = @(
				[ordered]@{
					version = $version
					update_link = "$repo/releases/download/v$version/$name"
					update_hash = "sha256:$hash"
					applications = [ordered]@{
						zotero = [ordered]@{
							strict_min_version = $zotero.strict_min_version
							strict_max_version = $zotero.strict_max_version
						}
					}
				}
			)
		}
	}
}
$updates | ConvertTo-Json -Depth 10 | Set-Content (Join-Path $out 'updates.json') -Encoding utf8NoBOM
Write-Output "Update file: $(Join-Path $out 'updates.json')"
