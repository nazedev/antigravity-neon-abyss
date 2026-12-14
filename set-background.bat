@echo off
chcp 65001 >nul
if "%~1"=="" (
    powershell -NoProfile -ExecutionPolicy Bypass -STA -File "%~dp0set-background.ps1"
) else (
    powershell -NoProfile -ExecutionPolicy Bypass -STA -File "%~dp0set-background.ps1" -ImagePath "%~1"
)
echo.
pause
