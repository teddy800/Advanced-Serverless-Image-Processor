# 🧪 TESTING GUIDE

## Quick Test Commands

### 1. Test Backend Health
```bash
curl http://localhost:3001/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2026-02-07T...",
  "uptime": 123.45,
  "environment": "development",
  "version": "2.0.0",
  "services": {
    "localstack": "http://localhost:4566",
    "s3": "connected",
    "dynamodb": "connected"
  }
}
```

### 2. Test Image Upload URL Generation
```bash
curl "http://localhost:3001/api/upload?filename=test.jpg&fileSize=1000"
```

### 3. Test Image Listing
```bash
curl http://localhost:3001/api/images
```

### 4. Test Analytics
```bash
curl http://localhost:3001/api/analytics
```

## Image Processing Tests

### Test Grayscale
```bash
curl -X POST http://localhost:3001/api/process/grayscale \
  -F "image=@test.jpg"
```

### Test Sepia
```bash
curl -X POST http://localhost:3001/api/process/sepia \
  -F "image=@test.jpg"
```

### Test Blur
```bash
curl -X POST http://localhost:3001/api/process/blur \
  -F "image=@test.jpg" \
  -F "level=10"
```

### Test Face Blur
```bash
curl -X POST http://localhost:3001/api/process/blur-faces \
  -F "image=@test.jpg" \
  -F "level=20"
```

### Test Watermark
```bash
curl -X POST http://localhost:3001/api/process/watermark \
  -F "image=@test.jpg" \
  -F "text=© 2026 MyBrand" \
  -F "position=bottom-right"
```

### Test Filter
```bash
curl -X POST http://localhost:3001/api/process/filter/vintage \
  -F "image=@test.jpg"
```

Available filters: vintage, dramatic, cool, warm, noir, fade, glow

### Test QR Code
```bash
curl -X POST http://localhost:3001/api/process/qrcode \
  -H "Content-Type: application/json" \
  -d '{"data":"https://example.com"}'
```

### Test Batch Processing
```bash
curl -X POST http://localhost:3001/api/process/batch \
  -F "images=@test1.jpg" \
  -F "images=@test2.jpg" \
  -F "images=@test3.jpg" \
  -F 'operations=[{"type":"grayscale"},{"type":"blur","level":5}]'
```

### Test ZIP All
```bash
curl -X POST http://localhost:3001/api/process/zip-all \
  -F "images=@test1.jpg" \
  -F "images=@test2.jpg" \
  -F "images=@test3.jpg" \
  -F 'operations=[{"type":"sepia"}]'
```

### Test Collage
```bash
curl -X POST http://localhost:3001/api/process/collage \
  -F "images=@test1.jpg" \
  -F "images=@test2.jpg" \
  -F "images=@test3.jpg" \
  -F "images=@test4.jpg"
```

## Frontend Testing

### Manual Testing Checklist

#### Dashboard Page
- [ ] Page loads without errors
- [ ] System status indicators show correct state
- [ ] Upload button works
- [ ] Recent images display
- [ ] Stats cards show data
- [ ] Navigation works

#### Image Editor Page
- [ ] Page loads without errors
- [ ] File upload works (drag & drop)
- [ ] File upload works (click to browse)
- [ ] Preview shows uploaded image
- [ ] All effect buttons are visible
- [ ] Effect buttons are clickable
- [ ] Processing shows loading state
- [ ] Processed image displays
- [ ] Download button works
- [ ] Batch upload works (multiple files)
- [ ] Batch processing works
- [ ] ZIP download works

#### Navigation
- [ ] Sidebar opens/closes
- [ ] All menu items work
- [ ] Active page is highlighted
- [ ] Page transitions are smooth
- [ ] Dark mode toggle works (if implemented)

#### Responsive Design
- [ ] Works on desktop (1920x1080)
- [ ] Works on laptop (1366x768)
- [ ] Works on tablet (768x1024)
- [ ] Works on mobile (375x667)

## Automated Tests

### Run All Tests
```bash
npm test
```

### Run Specific Test Suite
```bash
npm run test:unit
npm run test:integration
```

### Run Tests with Coverage
```bash
npm test -- --coverage
```

### Watch Mode
```bash
npm run test:watch
```

## Performance Testing

### Load Test with Apache Bench
```bash
# Install Apache Bench (ab)
# Windows: Download from Apache website
# Linux: sudo apt-get install apache2-utils

# Test health endpoint
ab -n 1000 -c 10 http://localhost:3001/health

# Test image listing
ab -n 100 -c 5 http://localhost:3001/api/images
```

### Expected Performance
- Health check: < 50ms
- Image listing: < 200ms
- Image upload: < 1s
- Image processing: < 3s
- Batch processing: < 10s

## Docker Testing

### Check Container Status
```bash
docker-compose ps
```

Expected output:
```
NAME                STATUS
localstack          Up (healthy)
```

### Check LocalStack Health
```bash
curl http://localhost:4566/_localstack/health
```

### View Container Logs
```bash
docker-compose logs localstack
docker-compose logs -f localstack  # Follow logs
```

### Restart Services
```bash
docker-compose restart localstack
```

## Integration Testing

### Full Workflow Test
1. Start all services
2. Upload an image
3. Process with multiple effects
4. Download result
5. Verify file exists
6. Check analytics updated

### Test Script
```bash
# 1. Health check
curl http://localhost:3001/health

# 2. Upload image
curl -X POST http://localhost:3001/api/upload-direct \
  -F "image=@test.jpg"

# 3. Process image
curl -X POST http://localhost:3001/api/process/grayscale \
  -F "image=@test.jpg" \
  -o processed.jpg

# 4. Verify file
ls -lh processed.jpg

# 5. Check analytics
curl http://localhost:3001/api/analytics
```

## Error Testing

### Test Invalid File Type
```bash
curl -X POST http://localhost:3001/api/upload-direct \
  -F "image=@test.txt"
```

Expected: 400 Bad Request

### Test Missing Parameters
```bash
curl http://localhost:3001/api/upload
```

Expected: 400 Bad Request with validation errors

### Test Large File
```bash
# Create 100MB file
dd if=/dev/zero of=large.jpg bs=1M count=100

curl -X POST http://localhost:3001/api/upload-direct \
  -F "image=@large.jpg"
```

Expected: 400 Bad Request (file too large)

### Test Rate Limiting
```bash
# Send 150 requests quickly
for i in {1..150}; do
  curl http://localhost:3001/health &
done
wait
```

Expected: Some requests return 429 Too Many Requests

## Security Testing

### Test CORS
```bash
curl -H "Origin: http://evil.com" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: X-Requested-With" \
  -X OPTIONS http://localhost:3001/api/upload
```

### Test SQL Injection (should be safe)
```bash
curl "http://localhost:3001/api/images?status='; DROP TABLE images; --"
```

Expected: Validation error or safe handling

### Test XSS (should be safe)
```bash
curl -X POST http://localhost:3001/api/process/watermark \
  -F "image=@test.jpg" \
  -F "text=<script>alert('xss')</script>"
```

Expected: Text is escaped/sanitized

## Troubleshooting Tests

### If Health Check Fails
1. Check if server is running: `netstat -an | findstr 3001`
2. Check server logs
3. Restart server: `npm run start:enhanced`

### If LocalStack Tests Fail
1. Check Docker: `docker ps`
2. Check LocalStack health: `curl http://localhost:4566/_localstack/health`
3. Restart LocalStack: `docker-compose restart localstack`
4. Check logs: `docker-compose logs localstack`

### If Image Processing Fails
1. Check file exists: `ls test.jpg`
2. Check file size: `ls -lh test.jpg`
3. Check file type: `file test.jpg`
4. Try with different image
5. Check server logs for errors

## Test Results Documentation

### Create Test Report
```bash
# Run tests and save output
npm test > test-results.txt 2>&1

# View coverage report
npm test -- --coverage
# Open: coverage/lcov-report/index.html
```

### Expected Coverage
- Statements: > 80%
- Branches: > 75%
- Functions: > 80%
- Lines: > 80%

## Continuous Testing

### Watch for Changes
```bash
# Backend
npm run dev

# Frontend
cd frontend
npm start
```

### Pre-commit Testing
```bash
# Run before committing
npm test
npm run lint
npm run format
```

## Success Criteria

✅ All health checks pass
✅ All API endpoints respond correctly
✅ Image processing works for all effects
✅ Batch processing completes successfully
✅ ZIP download works
✅ Frontend loads without errors
✅ All navigation works
✅ No console errors
✅ Performance meets targets
✅ Security tests pass
✅ Error handling works correctly

---

**Happy Testing! 🧪**
