#!/bin/bash

echo "🚀 Starting Advanced Serverless Image Processor with LocalStack"
echo "================================================================"

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Create necessary directories
mkdir -p uploads thumbs processed logs tmp/localstack

echo "📦 Installing dependencies..."
npm install

echo "🐳 Starting LocalStack container..."
docker-compose up -d localstack

echo "⏳ Waiting for LocalStack to initialize..."
sleep 15

# Check LocalStack health
echo "🏥 Checking LocalStack health..."
curl -s http://localhost:4566/_localstack/health | jq . || echo "LocalStack health check failed"

echo "🔧 Setting up LocalStack resources..."
node localstack-setup.js

echo "🚀 Starting application server..."
npm start &

echo ""
echo "✅ Advanced Serverless Image Processor is ready!"
echo ""
echo "📱 Frontend: http://localhost:3001"
echo "🔧 API: http://localhost:3001/api"
echo "🏥 Health: http://localhost:3001/health"
echo "🐳 LocalStack: http://localhost:4566"
echo "📊 LocalStack Health: http://localhost:4566/_localstack/health"
echo ""
echo "🎯 Ready for your Cloud Computing Final Project!"
echo ""
echo "Press Ctrl+C to stop all services"

# Keep script running
wait