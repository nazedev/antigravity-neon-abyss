@echo off
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0config.ps1" %*
if errorlevel 1 (
    echo.
    pause
    exit /b %errorlevel%
)
if "%~1"=="" pause
