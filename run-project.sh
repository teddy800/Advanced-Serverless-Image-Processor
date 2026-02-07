#!/bin/bash

echo "========================================"
echo "Advanced Serverless Image Processor"
echo "Linux/Mac Setup Script"
echo "========================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️ $1${NC}"
}

# Check if Docker is running
echo "Checking Docker..."
if ! docker info > /dev/null 2>&1; then
    print_error "Docker is not running. Please start Docker first."
    exit 1
fi
print_status "Docker is running"

# Check if Node.js is installed
echo "Checking Node.js..."
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js from https://nodejs.org/"
    exit 1
fi
print_status "Node.js is installed ($(node --version))"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    print_error "npm is not installed. Please install npm."
    exit 1
fi
print_status "npm is installed ($(npm --version))"

# Make scripts executable
echo ""
echo "Setting up permissions..."
chmod +x start.sh stop.sh run-project.sh
print_status "Scripts made executable"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install
if [ $? -ne 0 ]; then
    print_error "Failed to install dependencies"
    exit 1
fi
print_status "Main dependencies installed"

# Install frontend dependencies
echo "Installing frontend dependencies..."
cd frontend
npm install
if [ $? -ne 0 ]; then
    print_error "Failed to install frontend dependencies"
    exit 1
fi
cd ..
print_status "Frontend dependencies installed"

# Create necessary directories
echo ""
echo "Creating directories..."
mkdir -p uploads thumbs processed logs tmp/localstack
print_status "Directories created"

# Start LocalStack
echo ""
echo "🐳 Starting LocalStack container..."
docker-compose up -d localstack
if [ $? -ne 0 ]; then
    print_error "Failed to start LocalStack"
    exit 1
fi
print_status "LocalStack container started"

# Wait for LocalStack to initialize
echo ""
echo "⏳ Waiting for LocalStack to initialize..."
sleep 20

# Check LocalStack health
echo "Checking LocalStack health..."
if curl -s http://localhost:4566/_localstack/health > /dev/null; then
    print_status "LocalStack is healthy"
else
    print_warning "LocalStack health check failed, but continuing..."
fi

# Setup LocalStack resources
echo ""
echo "🔧 Setting up LocalStack resources..."
node localstack-setup.js
if [ $? -ne 0 ]; then
    print_warning "LocalStack setup may have failed, but continuing..."
else
    print_status "LocalStack resources created"
fi

# Final status check
echo ""
echo "🔍 Final status check..."

# Check if LocalStack is responding
if curl -s http://localhost:4566/_localstack/health > /dev/null; then
    print_status "LocalStack: Running on http://localhost:4566"
else
    print_error "LocalStack: Not responding"
fi

# Start the application server
echo ""
echo "🚀 Starting application server..."
echo ""
echo "========================================"
echo -e "${GREEN}Your application is starting!${NC}"
echo ""
echo -e "${BLUE}📱 Frontend: http://localhost:3001${NC}"
echo -e "${BLUE}🔧 API: http://localhost:3001/api${NC}"
echo -e "${BLUE}🏥 Health: http://localhost:3001/health${NC}"
echo -e "${BLUE}🐳 LocalStack: http://localhost:4566${NC}"
echo ""
echo -e "${YELLOW}Press Ctrl+C to stop the server${NC}"
echo "========================================"
echo ""

# Start the server
npm start