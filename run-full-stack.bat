@echo off
setlocal enabledelayedexpansion

echo ========================================
echo 🚀 Full Stack Application Launcher
echo Frontend + Backend + LocalStack
echo ========================================
echo.

REM Check Docker
echo Checking Docker...
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ ERROR: Docker is not running!
    echo Please start Docker Desktop first.
    pause
    exit /b 1
)
echo ✅ Docker is running
echo.

REM Install dependencies
echo 📦 Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install main dependencies
    pause
    exit /b 1
)

echo Installing frontend dependencies...
cd frontend
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install frontend dependencies
    cd ..
    pause
    exit /b 1
)
cd ..
echo ✅ Dependencies installed
echo.

REM Create directories
if not exist "uploads" mkdir uploads
if not exist "thumbs" mkdir thumbs
if not exist "processed" mkdir processed
if not exist "logs" mkdir logs
if not exist "tmp\localstack" mkdir tmp\localstack

REM Start LocalStack
echo 🐳 Starting LocalStack...
docker-compose up -d localstack
if %errorlevel% neq 0 (
    echo ❌ Failed to start LocalStack
    pause
    exit /b 1
)
echo ✅ LocalStack started
echo.

REM Wait for LocalStack
echo ⏳ Waiting for LocalStack to initialize (20 seconds)...
timeout /t 20 /nobreak >nul

REM Setup resources
echo 🔧 Setting up AWS resources...
node localstack-setup.js
echo.

REM Start backend in background
echo 🚀 Starting Backend Server...
start "Backend Server" cmd /k "npm start"
timeout /t 5 /nobreak >nul

REM Start frontend
echo 🎨 Starting Frontend Development Server...
cd frontend
start "Frontend Server" cmd /k "npm start"
cd ..

echo.
echo ========================================
echo ✅ FULL STACK APPLICATION STARTED!
echo ========================================
echo.
echo 🌐 Services Running:
echo.
echo 📱 Frontend (React):     http://localhost:3000
echo 🔧 Backend (Express):    http://localhost:3001
echo 🐳 LocalStack:           http://localhost:4566
echo.
echo 📊 Health Checks:
echo    Backend Health:       http://localhost:3001/health
echo    LocalStack Health:    http://localhost:4566/_localstack/health
echo.
echo 💡 Tips:
echo    - Frontend will open automatically in your browser
echo    - Backend API is running on port 3001
echo    - Two command windows will open (Backend and Frontend)
echo    - Close those windows to stop the servers
echo.
echo ⚠️  To stop everything:
echo    1. Close the Backend and Frontend command windows
echo    2. Run: docker-compose down
echo.
echo ========================================
echo.
pause