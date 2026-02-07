# Advanced Serverless Image Processor - Makefile
# LocalStack Docker Container Version

.PHONY: help install start stop build test clean logs status

# Default target
help: ## Show this help message
	@echo "Advanced Serverless Image Processor - LocalStack Docker Version"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# Installation and Setup
install: ## Install all dependencies
	@echo "🔧 Installing dependencies..."
	npm install
	cd frontend && npm install
	@echo "✅ Dependencies installed successfully!"

setup: ## Setup project permissions and directories
	@echo "🔧 Setting up project..."
	mkdir -p uploads thumbs processed logs tmp/localstack
	chmod +x start.sh stop.sh
	@echo "✅ Project setup completed!"

# LocalStack Management
start: ## Start LocalStack and application server
	@echo "🚀 Starting LocalStack and application..."
	./start.sh

stop: ## Stop all services
	@echo "🛑 Stopping all services..."
	./stop.sh

restart: stop start ## Restart all services

# Development
dev: ## Start development environment
	@echo "🔧 Starting development environment..."
	docker-compose up -d localstack
	sleep 10
	node localstack-setup.js
	npm run dev

server: ## Start application server only
	@echo "🔧 Starting application server..."
	npm start

# Testing
test: ## Run all tests
	@echo "🧪 Running tests..."
	npm run test-health
	npm run test-upload
	npm run test-images
	npm run test-analytics

test-upload: ## Test upload endpoint
	@echo "🧪 Testing upload endpoint..."
	curl -X GET "http://localhost:3001/upload?filename=test.jpg" | jq .

test-images: ## Test images endpoint
	@echo "🧪 Testing images endpoint..."
	curl -X GET "http://localhost:3001/images" | jq .

test-analytics: ## Test analytics endpoint
	@echo "🧪 Testing analytics endpoint..."
	curl -X GET "http://localhost:3001/analytics" | jq .

test-health: ## Test application health
	@echo "🧪 Testing application health..."
	curl -X GET "http://localhost:3001/health" | jq .

test-localstack: ## Test LocalStack health
	@echo "🧪 Testing LocalStack health..."
	curl -s http://localhost:4566/_localstack/health | jq .

# Monitoring and Logs
logs: ## Show all service logs
	@echo "📋 Showing service logs..."
	docker-compose logs -f

logs-localstack: ## Show LocalStack logs only
	@echo "📋 Showing LocalStack logs..."
	docker-compose logs -f localstack

status: ## Check service status
	@echo "📊 Checking service status..."
	@echo "Docker services:"
	docker-compose ps
	@echo ""
	@echo "LocalStack health:"
	curl -s http://localhost:4566/_localstack/health | jq . || echo "LocalStack not responding"
	@echo ""
	@echo "Application health:"
	curl -s http://localhost:3001/health | jq . || echo "Application not responding"

# Cleanup
clean: ## Clean up all data and containers
	@echo "🧹 Cleaning up..."
	docker-compose down -v
	rm -rf uploads/* thumbs/* processed/* logs/* tmp/*
	@echo "✅ Cleanup completed!"

# LocalStack specific commands
localstack-setup: ## Setup LocalStack resources
	@echo "🔧 Setting up LocalStack resources..."
	node localstack-setup.js

localstack-shell: ## Open shell in LocalStack container
	docker-compose exec localstack bash

# AWS CLI shortcuts (for LocalStack)
s3-list: ## List S3 buckets
	docker-compose exec localstack awslocal s3 ls

s3-create: ## Create test S3 bucket
	docker-compose exec localstack awslocal s3 mb s3://test-bucket

dynamodb-list: ## List DynamoDB tables
	docker-compose exec localstack awslocal dynamodb list-tables

dynamodb-scan: ## Scan main table
	docker-compose exec localstack awslocal dynamodb scan --table-name AdvancedImageMetadata

# Quick start for new users
quickstart: install setup start ## Complete setup for new users
	@echo ""
	@echo "🎉 Quick start completed!"
	@echo ""
	@echo "Your Advanced Serverless Image Processor is ready!"
	@echo ""
	@echo "📱 Frontend: http://localhost:3001"
	@echo "🔧 API: http://localhost:3001"
	@echo "🐳 LocalStack: http://localhost:4566"
	@echo ""
	@echo "Run 'make status' to check all services"
	@echo "Run 'make logs' to see live logs"
	@echo "Run 'make help' for more commands"

# Development utilities
upload-test-image: ## Upload a test image
	@echo "📤 Uploading test image..."
	curl -X POST -F "image=@test.jpg" http://localhost:3001/upload-direct || echo "Create a test.jpg file first"

create-test-data: ## Create test data in LocalStack
	@echo "📊 Creating test data..."
	node -e "console.log('Test data creation script would go here')"