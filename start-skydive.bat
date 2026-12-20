@echo off
title Vayun Skydive — Laptop Desktop Agent
cd /d "%~dp0"
echo =========================================================
echo  Vayun Skydive — Free Laptop AI Agent (Windows)
echo  Starting local OS bridge & web cockpit on :3000...
echo =========================================================
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js was not found in PATH. Install Node.js LTS from https://nodejs.org/ and try again.
  pause
  exit /b 1
)
if not exist "node_modules\" (
  echo First-time setup: installing npm packages...
  call npm.cmd install
  if %errorlevel% neq 0 (
    echo [ERROR] npm install failed. Check your connection and run npm install manually.
    pause
    exit /b 1
  )
)
start "" /min cmd /c "npm.cmd run dev"
timeout /t 3 /nobreak >nul
start "" msedge --app="http://localhost:3000/" 2>nul || start "" chrome --app="http://localhost:3000/" 2>nul || start "" "http://localhost:3000/"
echo Vayun Skydive is running! Keep the minimized terminal open while using Skydive.
