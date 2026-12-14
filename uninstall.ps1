param(
    [switch]$KillRunning
)
$ErrorActionPreference = 'Stop'

$AppDir    = Join-Path $env:LOCALAPPDATA 'Programs\Antigravity'
$Resources = Join-Path $AppDir 'resources'
$Asar      = Join-Path $Resources 'app.asar'
$Backup    = Join-Path $Resources 'app.asar.neon-abyss-backup'
$ThemeDst  = Join-Path $Resources 'neon-abyss-theme'

function Write-Step($msg) { Write-Host "[neon-abyss] $msg" -ForegroundColor Cyan }
function Fail($msg) { Write-Host "[neon-abyss] ERROR: $msg" -ForegroundColor Red; exit 1 }

$procs = @(Get-Process -Name 'Antigravity' -ErrorAction SilentlyContinue)
if ($procs.Count -gt 0) {
    if ($KillRunning) {
        Write-Step "Terminating running Antigravity processes..."
        $procs | Stop-Process -Force -Confirm:$false
        Start-Sleep -Seconds 2
    } else {
        $pids = ($procs | ForEach-Object { $_.Id }) -join ', '
        Fail "Antigravity is currently running (PID: $pids). Please close the application completely (including the system tray icon), or re-run with -KillRunning."
    }
}

if (Test-Path $Backup) {
    Write-Step "Restoring original app.asar from backup..."
    Copy-Item $Backup $Asar -Force
    Remove-Item $Backup -Force -Confirm:$false
} else {
    Write-Step "No backup found (app.asar.neon-abyss-backup). The original archive may have already been restored by an application update."
}

if (Test-Path $ThemeDst) {
    Write-Step "Removing deployed theme directory '$ThemeDst'..."
    Remove-Item $ThemeDst -Recurse -Force -Confirm:$false
}

Write-Step "Uninstallation complete. Antigravity has been restored to its default appearance."
