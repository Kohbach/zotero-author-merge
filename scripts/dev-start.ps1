# Starts Zotero with the test profile. Debug output goes to dev\zotero.log.
param(
	[switch] $JsConsole
)
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$zotero = "$env:ProgramFiles\Zotero\zotero.exe"
$log = Join-Path $root 'dev\zotero.log'

if (Get-Process zotero -ErrorAction SilentlyContinue) { throw 'Zotero is already running.' }

$arguments = @('-P', 'author-merge-dev', '-no-remote', '-ZoteroDebugText', '-purgecaches')
if ($JsConsole) { $arguments += '-jsconsole' }

$p = Start-Process $zotero -ArgumentList $arguments -PassThru `
	-RedirectStandardOutput $log -RedirectStandardError "$log.err"
Write-Output "Zotero started (PID $($p.Id)), log: $log"
