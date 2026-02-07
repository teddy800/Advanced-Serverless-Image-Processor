@echo off
echo ========================================
echo   FIXING ISSUES AND STARTING
echo ========================================
echo.

REM Kill any process on port 3001
echo [1/5] Stopping any process on port 3001...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3001') do (
    taskkill /F /PID %%a 2>nul
)
echo ✓ Port 3001 cleared

REM Fix frontend dependencies
echo.
echo [2/5] Fixing frontend dependencies...
cd frontend
rmdir /s /q node_modules 2>nul
del package-lock.json 2>nul
call npm install --legacy-peer-deps
if errorlevel 1 (
    echo ERROR: Frontend dependencies installation failed!
    cd ..
    pause
    exit /b 1
)
cd ..
echo ✓ Frontend dependencies fixed

REM Restart LocalStack if needed
echo.
echo [3/5] Ensuring LocalStack is running...
docker-compose restart localstack
timeout /t 10 /nobreak >nul
echo ✓ LocalStack restarted

REM Setup AWS resources
echo.
echo [4/5] Setting up AWS resources...
node localstack-setup.js
echo ✓ AWS resources configured

echo.
echo [5/5] Starting services...
echo.

REM Start backend server
start "Backend Server" cmd /k "node server-enhanced.js"
timeout /t 3 /nobreak >nul

REM Start frontend
start "Frontend App" cmd /k "cd frontend && npm start"

echo.
echo ========================================
echo   ALL SERVICES STARTED!
echo ========================================
echo.
echo Backend: http://localhost:3001
echo Frontend: http://localhost:3000
echo.
echo Two new windows opened:
echo   1. Backend Server (port 3001)
echo   2. Frontend App (port 3000)
echo.
echo Wait 30 seconds for frontend to compile...
echo Then open: http://localhost:3000
echo.
pause
