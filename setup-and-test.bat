@echo off
setlocal enabledelayedexpansion

echo ========================================
echo Advanced Serverless Image Processor
echo Complete Setup and Test Script
echo ========================================
echo.

REM Colors for Windows (limited)
set "GREEN=[92m"
set "RED=[91m"
set "YELLOW=[93m"
set "BLUE=[94m"
set "NC=[0m"

REM Step 1: Check Prerequisites
echo %BLUE%Step 1: Checking Prerequisites%NC%
echo.

REM Check Docker
echo Checking Docker...
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo %RED%ERROR: Docker is not running!%NC%
    echo Please start Docker Desktop and wait for it to fully load.
    echo Then run this script again.
    pause
    exit /b 1
)
echo %GREEN%✅ Docker is running%NC%

REM Check Node.js
echo Checking Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo %RED%ERROR: Node.js is not installed!%NC%
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo %GREEN%✅ Node.js is installed (%NODE_VERSION%)%NC%

REM Check npm
echo Checking npm...
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo %RED%ERROR: npm is not installed!%NC%
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i
echo %GREEN%✅ npm is installed (%NPM_VERSION%)%NC%

echo.

REM Step 2: Clean and Install Dependencies
echo %BLUE%Step 2: Installing Dependencies%NC%
echo.

echo Installing main dependencies...
call npm install
if %errorlevel% neq 0 (
    echo %RED%ERROR: Failed to install main dependencies%NC%
    pause
    exit /b 1
)
echo %GREEN%✅ Main dependencies installed%NC%

echo Installing frontend dependencies...
cd frontend
call npm install
if %errorlevel% neq 0 (
    echo %RED%ERROR: Failed to install frontend dependencies%NC%
    cd ..
    pause
    exit /b 1
)
cd ..
echo %GREEN%✅ Frontend dependencies installed%NC%

echo.

REM Step 3: Create Required Directories
echo %BLUE%Step 3: Creating Required Directories%NC%
echo.

if not exist "uploads" mkdir uploads
if not exist "thumbs" mkdir thumbs
if not exist "processed" mkdir processed
if not exist "logs" mkdir logs
if not exist "tmp" mkdir tmp
if not exist "tmp\localstack" mkdir tmp\localstack

echo %GREEN%✅ Directories created%NC%
echo.

REM Step 4: Start LocalStack
echo %BLUE%Step 4: Starting LocalStack%NC%
echo.

echo Starting LocalStack container...
docker-compose up -d localstack
if %errorlevel% neq 0 (
    echo %RED%ERROR: Failed to start LocalStack%NC%
    echo Trying to clean up and restart...
    docker-compose down
    docker-compose up -d localstack
    if %errorlevel% neq 0 (
        echo %RED%ERROR: LocalStack still failing to start%NC%
        pause
        exit /b 1
    )
)
echo %GREEN%✅ LocalStack container started%NC%

echo Waiting for LocalStack to initialize...
timeout /t 20 /nobreak >nul

echo.

REM Step 5: Test LocalStack Health
echo %BLUE%Step 5: Testing LocalStack Health%NC%
echo.

echo Testing LocalStack health...
curl -s http://localhost:4566/_localstack/health >nul 2>&1
if %errorlevel% neq 0 (
    echo %YELLOW%WARNING: LocalStack health check failed, but continuing...%NC%
    echo This might be normal during initial startup.
) else (
    echo %GREEN%✅ LocalStack is healthy%NC%
)

echo.

REM Step 6: Setup LocalStack Resources
echo %BLUE%Step 6: Setting up LocalStack Resources%NC%
echo.

echo Creating S3 buckets and DynamoDB tables...
node localstack-setup.js
if %errorlevel% neq 0 (
    echo %YELLOW%WARNING: LocalStack setup had issues, but continuing...%NC%
    echo This might be normal in local development.
) else (
    echo %GREEN%✅ LocalStack resources created%NC%
)

echo.

REM Step 7: Final Health Checks
echo %BLUE%Step 7: Final Health Checks%NC%
echo.

echo Checking LocalStack services...
curl -s http://localhost:4566/_localstack/health
echo.

echo Checking if ports are available...
netstat -an | findstr ":3001" >nul 2>&1
if %errorlevel% equ 0 (
    echo %YELLOW%WARNING: Port 3001 is already in use%NC%
    echo You may need to stop other services or use a different port.
)

netstat -an | findstr ":4566" >nul 2>&1
if %errorlevel% equ 0 (
    echo %GREEN%✅ LocalStack is running on port 4566%NC%
) else (
    echo %RED%ERROR: LocalStack is not running on port 4566%NC%
)

echo.

REM Step 8: Start Application
echo %BLUE%Step 8: Starting Application Server%NC%
echo.
echo ========================================
echo %GREEN%🚀 SETUP COMPLETE!%NC%
echo.
echo Your application is starting...
echo.
echo %BLUE%📱 Frontend: http://localhost:3001%NC%
echo %BLUE%🔧 API Health: http://localhost:3001/health%NC%
echo %BLUE%🐳 LocalStack: http://localhost:4566%NC%
echo %BLUE%📊 LocalStack Health: http://localhost:4566/_localstack/health%NC%
echo.
echo %YELLOW%Press Ctrl+C to stop the server%NC%
echo ========================================
echo.

REM Start the server
call npm start

REM If we get here, the server stopped
echo.
echo %YELLOW%Server stopped. To restart, run: npm start%NC%
echo To stop LocalStack: docker-compose down
pause