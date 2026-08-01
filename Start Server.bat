@echo off
title ChurnPredict AI Server
color 0A
echo ========================================
echo   ChurnPredict AI - Starting Server...
echo ========================================
echo.

cd /d "C:\Users\Deepak karthikeyan\ChurnProject"

taskkill /F /IM python.exe >nul 2>&1

echo Starting Flask server...
start /B python backend/app.py > server.log 2>&1

timeout /t 3 /nobreak >nul

echo.
echo ========================================
echo   Server is RUNNING!
echo.
echo   Open in browser:
echo   http://127.0.0.1:5000
echo.
echo   Press any key to STOP server
echo ========================================
pause >nul

taskkill /F /IM python.exe >nul 2>&1
echo Server stopped.
timeout /t 2 /nobreak >nul
