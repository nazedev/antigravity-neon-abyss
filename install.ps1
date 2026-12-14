param(
    [switch]$KillRunning,
    [ValidateSet("", "jellyfish", "birds", "both", "none")]
    [string]$Creature = "",
    [int]$CreatureCount = -1,
    [string]$Background = "",
    [double]$PanelOpacity = -1,
    [double]$BackgroundDim = -1,
    [string]$NeonColor = "",
    [int]$TargetFps = -1,
    [ValidateSet("", "on", "off", "true", "false")]
    [string]$CursorParticles = "",
    [ValidateSet("", "on", "off", "true", "false")]
    [string]$ClickFish = "",
    [int]$MaxFish = -1,
    [switch]$Force
)
$ErrorActionPreference = 'Stop'

$AppDir     = Join-Path $env:LOCALAPPDATA 'Programs\Antigravity'
$Resources  = Join-Path $AppDir 'resources'
$Asar       = Join-Path $Resources 'app.asar'
$Backup     = Join-Path $Resources 'app.asar.neon-abyss-backup'
$ThemeDst   = Join-Path $Resources 'neon-abyss-theme'
$Injector   = Join-Path $PSScriptRoot 'patch\neonAbyssTheme.js'
$ThemeSrc   = Join-Path $PSScriptRoot 'theme'
$ConfigSrc  = Join-Path $PSScriptRoot 'config.json'
$ConfigScript = Join-Path $PSScriptRoot 'config.ps1'
$Work       = Join-Path $env:TEMP ('neon-abyss-' + [guid]::NewGuid().ToString('N').Substring(0, 8))

function Write-Step($msg) { Write-Host "[neon-abyss] $msg" -ForegroundColor Cyan }
function Fail($msg) { Write-Host "[neon-abyss] ERROR: $msg" -ForegroundColor Red; exit 1 }

if (-not (Test-Path $Asar))     { Fail "Could not locate app.asar at '$Asar'. Please verify that Antigravity is installed." }
if (-not (Test-Path $Injector)) { Fail "Required loader file 'patch\neonAbyssTheme.js' was not found." }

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

try {
    Write-Step "Extracting app.asar..."
    npx --yes @electron/asar extract $Asar $Work
    if ($LASTEXITCODE -ne 0) { Fail "Failed to extract app.asar. Please ensure Node.js (v18+) and npx are available in PATH." }

    $UtilsPath = Join-Path $Work 'dist\utils.js'
    if (-not (Test-Path $UtilsPath)) { Fail "Expected file 'dist/utils.js' was not found inside app.asar." }
    $Utils = [System.IO.File]::ReadAllText($UtilsPath)

    $PackedInjector = Join-Path $Work 'dist\neonAbyssTheme.js'
    $AlreadyPatched = $Utils.Contains('neonAbyssTheme')
    $NeedsRepack = $false

    if ($AlreadyPatched) {
        $packedHash = if (Test-Path $PackedInjector) { (Get-FileHash $PackedInjector).Hash } else { '' }
        if ($packedHash -ne (Get-FileHash $Injector).Hash) {
            Write-Step "Loader update detected. Refreshing dist/neonAbyssTheme.js inside app.asar..."
            Copy-Item $Injector $PackedInjector -Force
            $NeedsRepack = $true
        } else {
            Write-Step "app.asar is already patched and up to date. Refreshing external theme assets only..."
        }
    } else {
        $A1 = 'const loadingOverlay_1 = require("./loadingOverlay");'
        $A2Candidates = @(
            'void loadHubWindowUrl(win, url, { skipBootstrapMint });',
            'void win.loadURL(url);'
        )
        $A2 = $A2Candidates | Where-Object { $Utils.Contains($_) } | Select-Object -First 1

        if (-not $Utils.Contains($A1)) { Fail "Patch anchor A1 was not found in dist/utils.js (unsupported Antigravity version). No files were modified." }
        if (-not $A2)                  { Fail "Window load anchor was not found in dist/utils.js (unsupported Antigravity version). No files were modified." }

        Write-Step "Patching dist/utils.js with minimal loader hook..."
        $Utils = $Utils.Replace($A1, $A1 + "`nconst neonAbyssTheme_1 = require(`"./neonAbyssTheme`");")
        $Utils = $Utils.Replace($A2, "(0, neonAbyssTheme_1.attachNeonAbyssTheme)(win);`n    " + $A2)
        [System.IO.File]::WriteAllText($UtilsPath, $Utils, (New-Object System.Text.UTF8Encoding($false)))

        Copy-Item $Injector $PackedInjector -Force

        Write-Step "Creating backup: app.asar -> app.asar.neon-abyss-backup"
        Copy-Item $Asar $Backup -Force
        $NeedsRepack = $true
    }

    if ($NeedsRepack) {
        Write-Step "Repacking app.asar..."
        $NewAsar = "$Asar.neon-abyss-new"
        npx --yes @electron/asar pack $Work $NewAsar
        if ($LASTEXITCODE -ne 0 -or -not (Test-Path $NewAsar)) {
            Fail "Failed to repack app.asar. The original archive was not modified."
        }
        Move-Item $NewAsar $Asar -Force
    }

    Write-Step "Deploying theme assets to '$ThemeDst'..."
    if (-not (Test-Path $ThemeDst)) {
        New-Item -ItemType Directory -Path $ThemeDst -Force | Out-Null
    }
    Copy-Item (Join-Path $ThemeSrc 'neon-abyss.css') (Join-Path $ThemeDst 'neon-abyss.css') -Force
    Copy-Item (Join-Path $ThemeSrc 'neon-abyss-fx.js') (Join-Path $ThemeDst 'neon-abyss-fx.js') -Force

    $ConfigDst = Join-Path $ThemeDst 'config.json'
    if (-not (Test-Path $ConfigDst)) {
        Copy-Item $ConfigSrc $ConfigDst -Force
    }

    $cfgArgs = @{}
    if (-not [string]::IsNullOrWhiteSpace($Creature))        { $cfgArgs.Creature = $Creature }
    if ($CreatureCount -ge 0)                                { $cfgArgs.CreatureCount = $CreatureCount }
    if (-not [string]::IsNullOrWhiteSpace($Background))      { $cfgArgs.Background = $Background }
    if ($PanelOpacity -ge 0)                                 { $cfgArgs.PanelOpacity = $PanelOpacity }
    if ($BackgroundDim -ge 0)                                { $cfgArgs.BackgroundDim = $BackgroundDim }
    if (-not [string]::IsNullOrWhiteSpace($NeonColor))       { $cfgArgs.NeonColor = $NeonColor }
    if ($TargetFps -ge 0)                                    { $cfgArgs.TargetFps = $TargetFps }
    if (-not [string]::IsNullOrWhiteSpace($CursorParticles)) { $cfgArgs.CursorParticles = $CursorParticles }
    if (-not [string]::IsNullOrWhiteSpace($ClickFish))       { $cfgArgs.ClickFish = $ClickFish }
    if ($MaxFish -ge 0)                                      { $cfgArgs.MaxFish = $MaxFish }
    if ($Force)                                              { $cfgArgs.Force = $true }

    if ($cfgArgs.Count -gt 0 -and (Test-Path $ConfigScript)) {
        & $ConfigScript @cfgArgs
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }
}
finally {
    if (Test-Path $Work) {
        Remove-Item $Work -Recurse -Force -Confirm:$false -ErrorAction SilentlyContinue
    }
}

Write-Host ""
Write-Host "  +--------------------------------------------------------------+" -ForegroundColor Cyan
Write-Host "  |  NEON ABYSS Theme installation completed successfully.       |" -ForegroundColor White
Write-Host "  |                                                              |" -ForegroundColor Cyan
Write-Host "  |  Next steps:                                                 |" -ForegroundColor White
Write-Host "  |  1. Launch Antigravity to apply the theme.                   |" -ForegroundColor White
Write-Host "  |  2. Set a custom wallpaper via set-background.bat            |" -ForegroundColor Green
Write-Host "  |  3. Update options anytime via config.bat (then Ctrl+R)      |" -ForegroundColor Yellow
Write-Host "  +--------------------------------------------------------------+" -ForegroundColor Cyan
Write-Host ""
