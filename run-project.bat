@echo off
echo ========================================
echo Advanced Serverless Image Processor
echo Windows Setup Script
echo ========================================
echo.

REM Check if Docker is running
echo Checking Docker...
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Docker is not running. Please start Docker Desktop first.
    pause
    exit /b 1
)
echo ✅ Docker is running

REM Check if Node.js is installed
echo Checking Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed. Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)
echo ✅ Node.js is installed

REM Install dependencies
echo.
echo 📦 Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)

REM Install frontend dependencies
echo Installing frontend dependencies...
cd frontend
call npm install
cd ..

REM Start LocalStack
echo.
echo 🐳 Starting LocalStack container...
docker-compose up -d localstack
if %errorlevel% neq 0 (
    echo ERROR: Failed to start LocalStack
    pause
    exit /b 1
)

REM Wait for LocalStack to initialize
echo ⏳ Waiting for LocalStack to initialize...
timeout /t 20 /nobreak >nul

REM Setup LocalStack resources
echo.
echo 🔧 Setting up LocalStack resources...
node localstack-setup.js
if %errorlevel% neq 0 (
    echo WARNING: LocalStack setup may have failed, but continuing...
)

REM Start the application server
echo.
echo 🚀 Starting application server...
echo.
echo ========================================
echo Your application is starting!
echo.
echo 📱 Frontend: http://localhost:3001
echo 🔧 API: http://localhost:3001/api
echo 🏥 Health: http://localhost:3001/health
echo 🐳 LocalStack: http://localhost:4566
echo.
echo Press Ctrl+C to stop the server
echo ========================================
echo.

call npm start