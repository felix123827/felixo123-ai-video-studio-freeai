@echo off
setlocal
title FELIXO123 AI VIDEO STUDIO 2.0
cd /d "%~dp0"

echo ========================================================
echo   FELIXO123 AI VIDEO STUDIO 2.0
echo ========================================================
echo.

if not exist "package.json" (
  echo [ERROR] package.json was not found.
  echo Keep this launcher inside the extracted Studio 2.0 folder.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js was not found in PATH.
  echo Install Node.js 22 LTS, then restart this launcher.
  pause
  exit /b 1
)

where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm.cmd was not found in PATH.
  echo Repair the Node.js installation, then try again.
  pause
  exit /b 1
)

if not exist ".env" if exist ".env.example" (
  echo Creating a local .env file from .env.example...
  copy ".env.example" ".env" >nul
)

if not exist "node_modules" (
  echo First-time setup: installing dependencies.
  echo This may use internet data and can take several minutes.
  call npm.cmd install
  if errorlevel 1 (
    echo [ERROR] Dependency installation failed.
    pause
    exit /b 1
  )
)

echo Starting the Studio from: %CD%
echo Keep this window open while using the Studio.
echo Open http://localhost:3000 in your browser.
echo Press Ctrl+C in this window to stop the Studio.
start "" cmd /c "timeout /t 5 /nobreak >nul ^& start http://localhost:3000"
call npm.cmd run dev
set EXITCODE=%ERRORLEVEL%
if not "%EXITCODE%"=="0" echo [ERROR] Studio stopped with exit code %EXITCODE%. Share the error text.
pause
exit /b %EXITCODE%
