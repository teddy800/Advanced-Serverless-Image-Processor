@echo off
echo ========================================
echo 🚀 Quick Start - Full Stack App
echo ========================================
echo.

REM Check Docker
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker is not running!
    echo.
    echo Please start Docker Desktop first, then run this script again.
    pause
    exit /b 1
)

echo ✅ Docker is running
echo.
echo Starting services...
echo.

REM Start LocalStack
echo 🐳 Starting LocalStack...
docker-compose up -d localstack

REM Wait
echo ⏳ Waiting 20 seconds for LocalStack...
timeout /t 20 /nobreak >nul

REM Setup
echo 🔧 Setting up resources...
node localstack-setup.js

REM Start backend
echo.
echo ========================================
echo 🚀 Starting Backend Server
echo ========================================
echo.
echo 📱 Frontend: http://localhost:3001
echo 🔧 Backend API: http://localhost:3001/api
echo 🏥 Health: http://localhost:3001/health
echo 🐳 LocalStack: http://localhost:4566
echo.
echo Press Ctrl+C to stop
echo ========================================
echo.

npm start