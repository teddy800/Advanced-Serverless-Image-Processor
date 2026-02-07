# 🚀 Step-by-Step Setup Guide
## Advanced Serverless Image Processing Platform with LocalStack

Follow these steps exactly to get your project running:

## 📋 Prerequisites Check

### 1. Install Required Software
```bash
# Check if Docker is installed
docker --version
# Should show: Docker version 20.x.x or higher

# Check if Docker Compose is installed
docker-compose --version
# Should show: docker-compose version 1.29.x or higher

# Check if Node.js is installed
node --version
# Should show: v18.x.x or higher

# Check if npm is installed
npm --version
# Should show: 8.x.x or higher
```

**If any are missing:**
- **Docker**: Download from https://www.docker.com/products/docker-desktop
- **Node.js**: Download from https://nodejs.org/ (LTS version)

### 2. Verify Docker is Running
```bash
# This should work without errors
docker info
```

## 🔧 Step 1: Project Setup

### Download and Prepare Project
```bash
# Navigate to your project directory
cd /path/to/your/advanced-image-processor

# Check if all files are present
ls -la
# You should see: docker-compose.yml, server.js, package.json, etc.

# Make scripts executable (Linux/Mac only)
chmod +x start.sh stop.sh

# For Windows users, you can skip the chmod command
```

## 📦 Step 2: Install Dependencies

```bash
# Install main project dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..

# Verify installation
ls node_modules
# Should show many folders (dependencies installed)
```

## 🐳 Step 3: Start LocalStack Container

```bash
# Start LocalStack in the background
docker-compose up -d localstack

# Check if container is running
docker-compose ps
# Should show localstack container as "Up"

# Wait for LocalStack to initialize (important!)
echo "Waiting for LocalStack to start..."
sleep 20

# Check LocalStack health
curl -s http://localhost:4566/_localstack/health
# Should return JSON with service statuses
```

**If LocalStack fails to start:**
```bash
# Check logs
docker-compose logs localstack

# Common fixes:
# 1. Stop any existing containers
docker-compose down

# 2. Remove old containers
docker system prune -f

# 3. Try again
docker-compose up -d localstack
```

## 🔧 Step 4: Setup LocalStack Resources

```bash
# Run the setup script to create S3 buckets and DynamoDB tables
node localstack-setup.js

# You should see output like:
# 🚀 Setting up LocalStack resources...
# 📦 Creating S3 buckets...
# ✅ Created bucket: advanced-image-processor-raw
# 🗄️ Creating DynamoDB tables...
# ✅ Created table: AdvancedImageMetadata
```

**Verify resources were created:**
```bash
# Check S3 buckets
docker-compose exec localstack awslocal s3 ls
# Should show your buckets

# Check DynamoDB tables
docker-compose exec localstack awslocal dynamodb list-tables
# Should show your tables
```

## 🚀 Step 5: Start Application Server

```bash
# Start the Express server
npm start

# You should see:
# 🚀 Advanced Image Processor Server Started!
# 📱 Frontend: http://localhost:3001
# 🔧 API: http://localhost:3001/api
# 🏥 Health: http://localhost:3001/health
```

**Keep this terminal open** - the server needs to keep running.

## ✅ Step 6: Test Everything is Working

### Open a new terminal and run these tests:

```bash
# Test 1: Health check
curl http://localhost:3001/health
# Should return JSON with status: "healthy"

# Test 2: LocalStack health
curl http://localhost:4566/_localstack/health
# Should return JSON with service statuses

# Test 3: Upload endpoint
curl "http://localhost:3001/upload?filename=test.jpg"
# Should return JSON with upload URL

# Test 4: Images endpoint
curl http://localhost:3001/images
# Should return JSON with images list (empty initially)
```

## 🌐 Step 7: Access the Frontend

1. Open your web browser
2. Go to: **http://localhost:3001**
3. You should see the Advanced Image Processor interface

### Test the Frontend:
1. Click on the upload area or drag an image file
2. Select an image file (JPG, PNG, WebP, etc.)
3. Click "🚀 Process with AI Magic ✨"
4. Watch the progress bar and see results

## 🎯 Alternative: One-Command Setup

If you prefer, you can use the automated script:

```bash
# Make sure you're in the project directory
pwd
# Should show your project path

# Run the start script (Linux/Mac)
./start.sh

# For Windows, run:
# start.sh
```

## 🔍 Troubleshooting

### Problem: Docker not starting
```bash
# Check Docker service
sudo systemctl status docker  # Linux
# or restart Docker Desktop on Windows/Mac
```

### Problem: Port already in use
```bash
# Check what's using port 4566
netstat -an | grep 4566
# or
lsof -i :4566

# Kill the process if needed
sudo kill -9 <process-id>
```

### Problem: LocalStack not responding
```bash
# Restart LocalStack
docker-compose restart localstack

# Check logs
docker-compose logs localstack

# Full reset
docker-compose down
docker-compose up -d localstack
```

### Problem: Application server won't start
```bash
# Check if port 3001 is free
netstat -an | grep 3001

# Try a different port
PORT=3002 npm start
```

### Problem: Dependencies not installing
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules
npm install
```

## 📊 Verify Everything is Working

### 1. Check Services Status
```bash
# All services should be running
docker-compose ps

# LocalStack health
curl -s http://localhost:4566/_localstack/health | jq .

# Application health
curl -s http://localhost:3001/health | jq .
```

### 2. Test File Upload
1. Go to http://localhost:3001
2. Upload a test image
3. Check if thumbnails are generated
4. Verify AI analysis results

### 3. Check Data Storage
```bash
# Check S3 buckets have files
docker-compose exec localstack awslocal s3 ls s3://advanced-image-processor-raw

# Check DynamoDB has records
docker-compose exec localstack awslocal dynamodb scan --table-name AdvancedImageMetadata
```

## 🎉 Success! Your Application is Running

You should now have:
- ✅ LocalStack running on http://localhost:4566
- ✅ Frontend running on http://localhost:3001
- ✅ API server responding to requests
- ✅ S3 buckets created and accessible
- ✅ DynamoDB tables created and accessible
- ✅ Image upload and processing working

## 🛑 How to Stop Everything

```bash
# Stop the application server (Ctrl+C in the server terminal)

# Stop LocalStack
docker-compose down

# Or use the stop script
./stop.sh
```

## 📝 Next Steps

1. **Upload Images**: Try uploading different image formats
2. **Explore Features**: Test face detection, thumbnails, analytics
3. **Check Logs**: Monitor processing in real-time
4. **Customize**: Modify settings in `server.js` or `package.json`

## 🆘 Need Help?

If you encounter issues:
1. Check the logs: `docker-compose logs localstack`
2. Verify all prerequisites are installed
3. Make sure ports 3001 and 4566 are free
4. Try the troubleshooting steps above

Your Advanced Serverless Image Processing Platform is now ready for your Cloud Computing Final Project! 🎓