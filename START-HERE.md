# 🚀 HOW TO RUN FRONTEND + BACKEND

## 📋 Prerequisites
- ✅ Docker Desktop is running (green whale icon in system tray)
- ✅ Node.js is installed
- ✅ You're in the project directory

---

## 🎯 OPTION 1: All-in-One Script (RECOMMENDED)

### Run Everything Together:

```powershell
.\run-full-stack.bat
```

This will:
1. ✅ Check Docker is running
2. ✅ Install all dependencies
3. ✅ Start LocalStack
4. ✅ Setup AWS resources
5. ✅ Start Backend server (port 3001)
6. ✅ Start Frontend dev server (port 3000)

### What You'll See:
- Two command windows will open:
  - **Backend Server** (Express API on port 3001)
  - **Frontend Server** (React app on port 3000)
- Your browser will automatically open to http://localhost:3000

### Access Your Application:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Health Check**: http://localhost:3001/health
- **LocalStack**: http://localhost:4566

---

## 🎯 OPTION 2: Backend Only (Serves Frontend Too)

The backend server already serves the frontend as static files!

```powershell
# 1. Start LocalStack
docker-compose up -d localstack

# 2. Wait for it to initialize
timeout /t 20

# 3. Setup resources
node localstack-setup.js

# 4. Start backend (serves frontend too)
npm start
```

### Access Your Application:
- **Everything**: http://localhost:3001

---

## 🎯 OPTION 3: Separate Frontend & Backend (Development Mode)

### Terminal 1 - Backend:
```powershell
# Start LocalStack
docker-compose up -d localstack

# Wait
timeout /t 20

# Setup resources
node localstack-setup.js

# Start backend
npm start
```

### Terminal 2 - Frontend:
```powershell
cd frontend
npm start
```

### Access Your Application:
- **Frontend (Dev)**: http://localhost:3000
- **Backend API**: http://localhost:3001

---

## 🛑 HOW TO STOP

### Stop All Services:
```powershell
# Close the Backend and Frontend command windows
# Then stop LocalStack:
docker-compose down
```

### Or use Ctrl+C in each terminal window

---

## 🔍 VERIFY EVERYTHING IS WORKING

### Check Backend:
```powershell
curl http://localhost:3001/health
```

Should return:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-28T...",
  "services": {
    "localstack": "http://localhost:4566",
    "s3": "connected",
    "dynamodb": "connected"
  }
}
```

### Check LocalStack:
```powershell
curl http://localhost:4566/_localstack/health
```

### Check Frontend:
Open browser: http://localhost:3000 or http://localhost:3001

---

## 📊 ARCHITECTURE

```
┌─────────────────────────────────────────────────┐
│                                                 │
│  Browser (http://localhost:3000 or 3001)       │
│                                                 │
└────────────────┬────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────┐
│  Frontend (React)                               │
│  - Port 3000 (dev) or served by backend        │
│  - Dashboard, Upload UI, Image Gallery         │
└────────────────┬────────────────────────────────┘
                 │
                 ↓ API Calls
┌─────────────────────────────────────────────────┐
│  Backend (Express)                              │
│  - Port 3001                                    │
│  - REST API, File Upload, Lambda Simulation    │
└────────────────┬────────────────────────────────┘
                 │
                 ↓ AWS SDK Calls
┌─────────────────────────────────────────────────┐
│  LocalStack (Docker)                            │
│  - Port 4566                                    │
│  - S3, DynamoDB, Lambda, API Gateway           │
└─────────────────────────────────────────────────┘
```

---

## 🐛 TROUBLESHOOTING

### Docker Not Running:
```powershell
# Check Docker status
docker info

# If error, start Docker Desktop from Start Menu
```

### Port Already in Use:
```powershell
# Check what's using port 3001
netstat -an | findstr :3001

# Use different port
set PORT=3002
npm start
```

### LocalStack Not Starting:
```powershell
# Check logs
docker-compose logs localstack

# Restart
docker-compose restart localstack
```

### Frontend Can't Connect to Backend:
1. Check backend is running: http://localhost:3001/health
2. Check frontend proxy in `frontend/package.json`:
   ```json
   "proxy": "http://localhost:3001"
   ```

---

## 💡 DEVELOPMENT TIPS

### Hot Reload:
- Frontend: Changes auto-reload (React dev server)
- Backend: Use `npm run dev` for auto-restart with nodemon

### View Logs:
```powershell
# LocalStack logs
docker-compose logs -f localstack

# Backend logs
# (shown in terminal where npm start is running)
```

### Test API Endpoints:
```powershell
# Health check
curl http://localhost:3001/health

# Generate upload URL
curl "http://localhost:3001/upload?filename=test.jpg"

# List images
curl http://localhost:3001/images

# Analytics
curl http://localhost:3001/analytics
```

---

## 🎉 SUCCESS CHECKLIST

- [ ] Docker Desktop is running (green whale icon)
- [ ] LocalStack container is running
- [ ] Backend server is running on port 3001
- [ ] Frontend is accessible (port 3000 or 3001)
- [ ] Health check returns "healthy"
- [ ] Can see Dashboard in browser
- [ ] Can upload images

---

## 📞 NEED HELP?

If something doesn't work:
1. Check Docker Desktop is running
2. Check all ports are free (3000, 3001, 4566)
3. Check logs for error messages
4. Try restarting everything:
   ```powershell
   docker-compose down
   .\run-full-stack.bat
   ```

---

**Ready to start? Run: `.\run-full-stack.bat`** 🚀
