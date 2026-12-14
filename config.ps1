param(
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

$ThemeDst = Join-Path $env:LOCALAPPDATA 'Programs\Antigravity\resources\neon-abyss-theme'
$ConfigPath = Join-Path $ThemeDst 'config.json'
$DefaultConfigPath = Join-Path $PSScriptRoot 'config.json'
$SetBgScript = Join-Path $PSScriptRoot 'set-background.ps1'

function Write-Step($msg) { Write-Host "[neon-abyss] $msg" -ForegroundColor Cyan }
function Fail($msg) { Write-Host "[neon-abyss] ERROR: $msg" -ForegroundColor Red; exit 1 }

if (-not (Test-Path $ThemeDst)) {
    New-Item -ItemType Directory -Path $ThemeDst -Force | Out-Null
}

if (-not (Test-Path $ConfigPath)) {
    if (Test-Path $DefaultConfigPath) {
        Copy-Item $DefaultConfigPath $ConfigPath -Force
    } else {
        $fallback = [ordered]@{
            backgroundImage = "auto"
            backgroundDim = 0.42
            panelOpacity = 0.68
            ambientCreature = "jellyfish"
            creatureCount = 5
            enableCursorParticles = $true
            enableClickFish = $true
            maxFish = 12
            neonColor = "#00d8ff"
            targetFps = 60
        } | ConvertTo-Json
        [System.IO.File]::WriteAllText($ConfigPath, $fallback, (New-Object System.Text.UTF8Encoding($false)))
    }
}

$cfg = Get-Content $ConfigPath -Raw | ConvertFrom-Json
$changed = $false

if (-not [string]::IsNullOrWhiteSpace($Creature)) {
    $cfg.ambientCreature = $Creature.ToLower()
    Write-Step "ambientCreature set to: $($cfg.ambientCreature)"
    $changed = $true
}

if ($CreatureCount -ge 0) {
    if ($CreatureCount -gt 12) { Fail "CreatureCount must be between 0 and 12." }
    $cfg.creatureCount = $CreatureCount
    Write-Step "creatureCount set to: $CreatureCount"
    $changed = $true
}

if ($PanelOpacity -ge 0) {
    if ($PanelOpacity -lt 0.20 -or $PanelOpacity -gt 0.95) { Fail "PanelOpacity must be between 0.20 and 0.95." }
    $cfg.panelOpacity = [Math]::Round($PanelOpacity, 2)
    Write-Step "panelOpacity set to: $($cfg.panelOpacity)"
    $changed = $true
}

if ($BackgroundDim -ge 0) {
    if ($BackgroundDim -lt 0.0 -or $BackgroundDim -gt 0.90) { Fail "BackgroundDim must be between 0.0 and 0.90." }
    $cfg.backgroundDim = [Math]::Round($BackgroundDim, 2)
    Write-Step "backgroundDim set to: $($cfg.backgroundDim)"
    $changed = $true
}

if (-not [string]::IsNullOrWhiteSpace($NeonColor)) {
    if ($NeonColor -notmatch '^#[0-9a-fA-F]{6}$') { Fail "NeonColor must be a 6-digit hex color (e.g. #00d8ff)." }
    $cfg.neonColor = $NeonColor
    Write-Step "neonColor set to: $NeonColor"
    $changed = $true
}

if ($TargetFps -ge 0) {
    if ($TargetFps -lt 15 -or $TargetFps -gt 120) { Fail "TargetFps must be between 15 and 120." }
    $cfg.targetFps = $TargetFps
    Write-Step "targetFps set to: $TargetFps"
    $changed = $true
}

if (-not [string]::IsNullOrWhiteSpace($CursorParticles)) {
    $val = $CursorParticles.ToLower() -in @('on', 'true')
    $cfg.enableCursorParticles = $val
    Write-Step "enableCursorParticles set to: $val"
    $changed = $true
}

if (-not [string]::IsNullOrWhiteSpace($ClickFish)) {
    $val = $ClickFish.ToLower() -in @('on', 'true')
    $cfg.enableClickFish = $val
    Write-Step "enableClickFish set to: $val"
    $changed = $true
}

if ($MaxFish -ge 0) {
    if ($MaxFish -lt 1 -or $MaxFish -gt 24) { Fail "MaxFish must be between 1 and 24." }
    $cfg.maxFish = $MaxFish
    Write-Step "maxFish set to: $MaxFish"
    $changed = $true
}

if (-not [string]::IsNullOrWhiteSpace($Background)) {
    $bgLower = $Background.Trim().ToLower()
    if ($bgLower -eq 'clear') {
        & $SetBgScript -Clear
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
        $cfg.backgroundImage = "auto"
        $changed = $true
    } elseif ($bgLower -eq 'none' -or $bgLower -eq 'auto') {
        $cfg.backgroundImage = $bgLower
        Write-Step "backgroundImage set to: $bgLower"
        $changed = $true
    } else {
        $bgArgs = @{ ImagePath = $Background }
        if ($Force) { $bgArgs.Force = $true }
        & $SetBgScript @bgArgs
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
        $cfg.backgroundImage = "auto"
        $changed = $true
    }
}

if ($changed) {
    $json = $cfg | ConvertTo-Json
    [System.IO.File]::WriteAllText($ConfigPath, $json, (New-Object System.Text.UTF8Encoding($false)))
    Write-Host "[neon-abyss] Configuration saved to '$ConfigPath'." -ForegroundColor Green
    Write-Host "[neon-abyss] Press Ctrl+R inside Antigravity to apply changes immediately." -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "[neon-abyss] Current configuration ($ConfigPath):" -ForegroundColor Cyan
    Get-Content $ConfigPath | Write-Host
    Write-Host ""
    Write-Host "Usage examples (CMD or PowerShell):" -ForegroundColor Yellow
    Write-Host "  config.bat -Creature jellyfish"
    Write-Host "  config.bat -Creature birds -PanelOpacity 0.35 -BackgroundDim 0.35"
    Write-Host '  config.bat -Background "C:\Path\To\wallpaper.jpg"'
    Write-Host "  config.bat -Background clear"
    Write-Host "  config.bat -NeonColor #00ffcc -TargetFps 45"
    Write-Host ""
}
