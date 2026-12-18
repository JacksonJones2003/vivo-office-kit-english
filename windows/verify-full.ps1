# Checks that the patch data has a complete full translation for an installed vivo Office Kit.
#
#   powershell -File verify-full.ps1 [-App "C:\Program Files (x86)\pcsuite"]
#
# Exit codes: 0 = Full translation data matches this exact build; 1 = it does not.
# This is the check to run before adding a version to full_versions in latest.json,
# and whenever a new vivo Office Kit release is received. It only reads the app.
param([string]$App = '')
$ErrorActionPreference = 'Stop'
$DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$PATCHER = Join-Path $DIR 'patcher.ps1'
$ps = Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe'
$a = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $PATCHER, 'status')
if ($App) { $a += @('-App', $App) }
$lines = @(& $ps @a 2>&1)
$rc = $LASTEXITCODE
if ($rc -ne 0) {
    Write-Output ($lines -join [Environment]::NewLine)
    exit 1
}
$state = [string]$lines[0]
$app = [string]$lines[1]
$mode = [string]$lines[2]
$detail = [string]$lines[3]
$missing = ''
if ($lines.Count -gt 4 -and ([string]$lines[4]) -match '^missing=(.*)$') { $missing = $Matches[1] }
Write-Output "vivo Office Kit: $app"
Write-Output "State: $state"
Write-Output "Mode: $mode"
Write-Output "Detail: $detail"
if ($missing) { Write-Output "Files without a full translation: $missing" }
if ($mode -eq 'full') {
    Write-Output 'PASS: the full-translation data matches this exact vivo Office Kit build.'
    exit 0
}
Write-Output 'FAIL: full translation data does not match this exact build. Do not publish this version as fully supported.'
exit 1
