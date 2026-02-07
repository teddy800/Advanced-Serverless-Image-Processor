@echo off
echo Starting Advanced Serverless Image Processor...
echo.

REM Check Docker
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Please start Docker Desktop first!
    echo Then run this script again.
    pause
    exit /b 1
)

echo ✅ Docker is running
echo.

REM Install dependencies
echo Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)

REM Start LocalStack
echo Starting LocalStack...
docker-compose up -d localstack
if %errorlevel% neq 0 (
    echo ERROR: Failed to start LocalStack
    pause
    exit /b 1
)

REM Wait and setup
echo Waiting for LocalStack to start...
timeout /t 15 /nobreak >nul

echo Setting up resources...
node localstack-setup.js

REM Start server
echo.
echo ========================================
echo 🚀 Starting Application Server
echo.
echo 📱 Frontend: http://localhost:3001
echo 🔧 API: http://localhost:3001/health
echo 🐳 LocalStack: http://localhost:4566
echo.
echo Press Ctrl+C to stop
echo ========================================
echo.

call npm start