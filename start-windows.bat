@echo off
title FELIXO123 AI VIDEO STUDIO
echo ========================================================
echo   FELIXO123 AI VIDEO STUDIO - Windows Launcher
echo ========================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js 20 LTS or 22 LTS from https://nodejs.org/
    pause
    exit /b 1
)

if not exist ".env" (
    echo Creating .env from .env.example...
    copy ".env.example" ".env" >nul
)

if not exist "node_modules" (
    echo Installing application dependencies...
    call npm install
)

echo.
echo Starting FELIXO123 AI VIDEO STUDIO on http://localhost:3000 ...
start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:3000"
call npm run dev
pause
