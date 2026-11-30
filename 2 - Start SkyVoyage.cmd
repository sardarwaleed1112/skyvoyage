@echo off
title SkyVoyage - keep this window open
if exist "%USERPROFILE%\MySQL\start-mysql.ps1" powershell -ExecutionPolicy Bypass -File "%USERPROFILE%\MySQL\start-mysql.ps1"
cd /d "%~dp0backend"
if not exist "node_modules" (echo Run "1 - Setup (run once).cmd" first. & pause & exit /b)
echo SkyVoyage is starting on http://localhost:5000
echo Keep this window open while using the website. Close it to stop.
start "" http://localhost:5000
node server.js
pause
