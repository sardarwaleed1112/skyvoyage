@echo off
title SkyVoyage - Setup
cd /d "%~dp0backend"

where node >nul 2>nul || (echo Node.js is not installed. Install it from https://nodejs.org and run this again. & pause & exit /b)

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo A settings file was created: backend\.env
  echo Put your MySQL root password after DB_PASSWORD=  then save, close Notepad and run this file again.
  notepad ".env"
  pause
  exit /b
)

if exist "%USERPROFILE%\MySQL\start-mysql.ps1" powershell -ExecutionPolicy Bypass -File "%USERPROFILE%\MySQL\start-mysql.ps1"

echo Installing packages...
call npm install --no-audit --no-fund || (echo npm install failed. & pause & exit /b)

echo.
echo Creating the database (takes 1-2 minutes)...
call npm run db:setup || (echo. & echo Database setup failed. Check that MySQL is running and the password in backend\.env is correct. & pause & exit /b)

echo.
echo Setup complete! Now double-click "2 - Start SkyVoyage.cmd"
pause
