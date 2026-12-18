@echo off
title Vayun Skydive — Laptop Desktop Agent
cd /d "%~dp0"
echo =========================================================
echo  Vayun Skydive — Free Laptop AI Agent (Windows)
echo  Starting local OS bridge & web cockpit on :3000...
echo =========================================================
start "" /min cmd /c "npm.cmd run dev"
timeout /t 3 /nobreak >nul
start "" msedge --app="http://localhost:3000/" 2>nul || start "" chrome --app="http://localhost:3000/" 2>nul || start "" "http://localhost:3000/"
echo Vayun Skydive is running! Keep the minimized terminal open while using Skydive.
