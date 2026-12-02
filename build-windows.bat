@echo off
title FELIXO123 AI VIDEO STUDIO - Production Build
echo Building FELIXO123 AI VIDEO STUDIO for production...
call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Production build failed.
    pause
    exit /b 1
)
echo.
echo Build succeeded! Run "npm start" (with NODE_ENV=production) to launch on port 3000.
pause
