@echo off
title AttenDesk — Seminar Registration & QR Check-In
cd /d "%~dp0"

echo ========================================================
echo   AttenDesk — Seminar Registration ^& QR Check-In App
echo ========================================================
echo.

if not exist "node_modules" (
  echo Installing server dependencies...
  call npm install
)

if not exist "client\dist\index.html" (
  echo Building GUI interface...
  call npm --prefix client install
  call npm run build
)

echo Starting AttenDesk GUI on http://localhost:4000 ...
echo (Keep this window open while using the app. Close it to stop.)
echo.

start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:4000"
node server/index.js
pause
