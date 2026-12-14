param(
    [string]$ImagePath = "",
    [switch]$Clear,
    [switch]$Force
)
$ErrorActionPreference = 'Stop'

$MinWidth = 800
$MinHeight = 600
$ThemeDst = Join-Path $env:LOCALAPPDATA 'Programs\Antigravity\resources\neon-abyss-theme'
if (-not (Test-Path $ThemeDst)) {
    New-Item -ItemType Directory -Path $ThemeDst -Force | Out-Null
}

function Remove-ExistingBg {
    foreach ($name in @('bg.webp', 'bg.jpg', 'bg.jpeg', 'bg.png', 'bg.gif')) {
        $p = Join-Path $ThemeDst $name
        if (Test-Path $p) { Remove-Item $p -Force }
    }
}

function Get-WebpDimensions($path) {
    $bytes = [System.IO.File]::ReadAllBytes($path)
    if ($bytes.Length -lt 30) { return $null }
    $riff = [System.Text.Encoding]::ASCII.GetString($bytes, 0, 4)
    $webp = [System.Text.Encoding]::ASCII.GetString($bytes, 8, 4)
    if ($riff -ne 'RIFF' -or $webp -ne 'WEBP') { return $null }
    $chunk = [System.Text.Encoding]::ASCII.GetString($bytes, 12, 4)
    if ($chunk -eq 'VP8X' -and $bytes.Length -ge 30) {
        $w = 1 + ($bytes[24] -bor ($bytes[25] -shl 8) -bor ($bytes[26] -shl 16))
        $h = 1 + ($bytes[27] -bor ($bytes[28] -shl 8) -bor ($bytes[29] -shl 16))
        return @{ Width = $w; Height = $h }
    }
    if ($chunk -eq 'VP8 ' -and $bytes.Length -ge 30) {
        $w = ([BitConverter]::ToUInt16($bytes, 26)) -band 0x3FFF
        $h = ([BitConverter]::ToUInt16($bytes, 28)) -band 0x3FFF
        return @{ Width = $w; Height = $h }
    }
    if ($chunk -eq 'VP8L' -and $bytes.Length -ge 25) {
        $bits = [BitConverter]::ToUInt32($bytes, 21)
        $w = 1 + ($bits -band 0x3FFF)
        $h = 1 + (($bits -shr 14) -band 0x3FFF)
        return @{ Width = $w; Height = $h }
    }
    return $null
}

function Get-ImageDimensions($path, $ext) {
    if ($ext -eq '.webp') {
        return Get-WebpDimensions $path
    }
    Add-Type -AssemblyName System.Drawing
    $img = $null
    try {
        $img = [System.Drawing.Image]::FromFile($path)
        return @{ Width = $img.Width; Height = $img.Height }
    } finally {
        if ($img) { $img.Dispose() }
    }
}

function Save-OptimizedWallpaper($srcPath, $dstPath) {
    Add-Type -AssemblyName System.Drawing
    $img = [System.Drawing.Image]::FromFile($srcPath)
    try {
        $maxDim = 1920
        $w = $img.Width
        $h = $img.Height
        if ($w -gt $maxDim -or $h -gt $maxDim) {
            $scale = [Math]::Min($maxDim / $w, $maxDim / $h)
            $nw = [int][Math]::Round($w * $scale)
            $nh = [int][Math]::Round($h * $scale)
        } else {
            $nw = $w
            $nh = $h
        }

        $bmp = New-Object System.Drawing.Bitmap($nw, $nh)
        try {
            $g = [System.Drawing.Graphics]::FromImage($bmp)
            try {
                $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
                $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
                $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
                $g.DrawImage($img, 0, 0, $nw, $nh)
            } finally {
                $g.Dispose()
            }

            $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
            $encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
            $encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]86)
            $bmp.Save($dstPath, $codec, $encParams)
        } finally {
            $bmp.Dispose()
        }
    } finally {
        $img.Dispose()
    }
}

if ($Clear) {
    Remove-ExistingBg
    Write-Host "[neon-abyss] Custom background image removed. Reverted to the built-in gradient." -ForegroundColor Cyan
    Write-Host "[neon-abyss] Press Ctrl+R inside Antigravity to apply changes immediately." -ForegroundColor Green
    exit 0
}

if ([string]::IsNullOrWhiteSpace($ImagePath)) {
    Add-Type -AssemblyName System.Windows.Forms
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.Title = "Select Background Image for Antigravity Neon Abyss"
    $dlg.Filter = "Image Files (*.jpg;*.jpeg;*.png;*.webp;*.gif)|*.jpg;*.jpeg;*.png;*.webp;*.gif|All Files (*.*)|*.*"
    if ($dlg.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) {
        Write-Host "[neon-abyss] Operation cancelled by user." -ForegroundColor Yellow
        exit 0
    }
    $ImagePath = $dlg.FileName
}

if (-not (Test-Path $ImagePath)) {
    Write-Host "[neon-abyss] ERROR: File not found: '$ImagePath'" -ForegroundColor Red
    exit 1
}

$ext = [System.IO.Path]::GetExtension($ImagePath).ToLower()
if ($ext -notin @('.jpg', '.jpeg', '.png', '.webp', '.gif')) {
    Write-Host "[neon-abyss] ERROR: Unsupported image format '$ext'. Supported formats: JPG, PNG, WEBP, GIF." -ForegroundColor Red
    exit 1
}

try {
    $dims = Get-ImageDimensions $ImagePath $ext
} catch {
    Write-Host "[neon-abyss] ERROR: Invalid or corrupted image file: '$ImagePath'" -ForegroundColor Red
    exit 1
}

if ($null -eq $dims) {
    Write-Host "[neon-abyss] ERROR: Could not read image dimensions from '$ImagePath'." -ForegroundColor Red
    exit 1
}

if (-not $Force -and ($dims.Width -lt $MinWidth -or $dims.Height -lt $MinHeight)) {
    Write-Host "[neon-abyss] ERROR: Image resolution is too small ($($dims.Width)x$($dims.Height)). Minimum required size is ${MinWidth}x${MinHeight} pixels (use -Force to override)." -ForegroundColor Red
    exit 1
}

Remove-ExistingBg
$sizeBytes = (Get-Item $ImagePath).Length
$maxRawBytes = 1200 * 1024

if ($sizeBytes -gt $maxRawBytes -and $ext -in @('.jpg', '.jpeg', '.png')) {
    $dest = Join-Path $ThemeDst 'bg.jpg'
    try {
        Save-OptimizedWallpaper $ImagePath $dest
        $newKb = [Math]::Round((Get-Item $dest).Length / 1KB, 0)
        Write-Host "[neon-abyss] Large image ($($dims.Width)x$($dims.Height)) optimized to ${newKb} KB: '$dest'" -ForegroundColor Cyan
    } catch {
        $dest = Join-Path $ThemeDst ("bg" + $ext)
        Copy-Item $ImagePath $dest -Force
        Write-Host "[neon-abyss] Custom wallpaper installed ($($dims.Width)x$($dims.Height)): '$dest'" -ForegroundColor Cyan
    }
} else {
    $dest = Join-Path $ThemeDst ("bg" + $ext)
    Copy-Item $ImagePath $dest -Force
    Write-Host "[neon-abyss] Custom wallpaper installed ($($dims.Width)x$($dims.Height)): '$dest'" -ForegroundColor Cyan
}

Write-Host "[neon-abyss] Press Ctrl+R inside Antigravity to apply changes immediately." -ForegroundColor Green
