#!/bin/bash

echo "🛑 Stopping Advanced Serverless Image Processor"
echo "==============================================="

# Stop Node.js server
echo "🔧 Stopping application server..."
pkill -f "node server.js" || true

# Stop Docker containers
echo "🐳 Stopping Docker containers..."
docker-compose down

echo "🧹 Cleaning up temporary files..."
rm -rf uploads/* thumbs/* processed/* logs/*

echo "✅ All services stopped successfully!"
echo ""
echo "To start again, run: ./start.sh"