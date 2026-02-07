@echo off
echo ========================================
echo   ULTIMATE IMAGE PROCESSOR LAUNCHER
echo   Version 2.0 - Full Stack Edition
echo ========================================
echo.

REM Check if Docker is running
echo [1/6] Checking Docker...
docker info >nul 2>&1
if errorlevel 1 (
    echo ERROR: Docker is not running!
    echo Please start Docker Desktop and try again.
    pause
    exit /b 1
)
echo ✓ Docker is running

REM Create required directories
echo.
echo [2/6] Creating directories...
if not exist "uploads" mkdir uploads
if not exist "processed" mkdir processed
if not exist "thumbs" mkdir thumbs
if not exist "logs" mkdir logs
echo ✓ Directories created

REM Install backend dependencies
echo.
echo [3/6] Installing backend dependencies...
call npm install --legacy-peer-deps
if errorlevel 1 (
    echo ERROR: Backend dependencies installation failed!
    pause
    exit /b 1
)
echo ✓ Backend dependencies installed

REM Install frontend dependencies
echo.
echo [4/6] Installing frontend dependencies...
cd frontend
call npm install --legacy-peer-deps
if errorlevel 1 (
    echo ERROR: Frontend dependencies installation failed!
    cd ..
    pause
    exit /b 1
)
cd ..
echo ✓ Frontend dependencies installed

REM Start LocalStack
echo.
echo [5/6] Starting LocalStack...
docker-compose up -d localstack
timeout /t 10 /nobreak >nul
echo ✓ LocalStack started

REM Setup AWS resources
echo.
echo [6/6] Setting up AWS resources...
node localstack-setup.js
echo ✓ AWS resources configured

echo.
echo ========================================
echo   STARTING SERVICES
echo ========================================
echo.
echo Backend Server: http://localhost:3001
echo Frontend App: http://localhost:3000
echo API Docs: http://localhost:3001/api-docs
echo.
echo Press Ctrl+C to stop all services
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
echo API Docs: http://localhost:3001/api-docs
echo.
echo Features Available:
echo   ✓ Dashboard with real-time stats
echo   ✓ Advanced Image Editor with 30+ effects
echo   ✓ Batch processing
echo   ✓ ZIP download
echo   ✓ Face blur for privacy
echo   ✓ Watermarking
echo   ✓ Instagram-like filters
echo   ✓ QR code generation
echo   ✓ Collage creation
echo.
echo Press any key to open the application...
pause >nul
start http://localhost:3000
