@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install Node.js 22 LTS or later.
  echo Then run this file again.
  pause
  exit /b 1
)
echo MedXAI - local application
echo Open http://127.0.0.1:3001 in your browser after the server starts.
echo Keep this window open. Press Ctrl+C to stop.
echo.
node server/index.mjs
pause
