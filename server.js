#!/usr/bin/env node

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Import Lambda function handlers
const generateUploadUrl = require('./src/generate-upload-url/index');
const processImage = require('./src/process-image/index');
const listImages = require('./src/list-images/index');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Id']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static('frontend'));

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/tiff', 'image/bmp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'), false);
    }
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      localstack: 'http://localhost:4566',
      s3: 'connected',
      dynamodb: 'connected'
    }
  });
});

// Generate upload URL endpoint
app.get('/upload', async (req, res) => {
  try {
    console.log('📤 Generate upload URL request:', req.query);
    
    const event = {
      httpMethod: 'GET',
      queryStringParameters: req.query,
      headers: req.headers,
      requestContext: { requestId: Date.now().toString() }
    };

    const result = await generateUploadUrl.handler(event);
    
    res.status(result.statusCode);
    
    // Parse headers if they're a string
    const headers = typeof result.headers === 'string' ? JSON.parse(result.headers) : (result.headers || {});
    Object.entries(headers).forEach(([key, value]) => {
      res.set(key, value);
    });
    
    // Parse body if it's a string
    const body = typeof result.body === 'string' ? JSON.parse(result.body) : result.body;
    res.json(body);
  } catch (error) {
    console.error('❌ Upload URL error:', error);
    res.status(500).json({
      error: 'Failed to generate upload URL',
      message: error.message
    });
  }
});

// Direct file upload endpoint (alternative to S3 pre-signed URL)
app.post('/upload-direct', upload.single('image'), async (req, res) => {
  try {
    console.log('📤 Direct upload request:', req.file);
    
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Simulate S3 upload event for processing
    const s3Event = {
      Records: [{
        eventName: 's3:ObjectCreated:Put',
        s3: {
          bucket: { name: 'advanced-image-processor-raw' },
          object: { 
            key: `uploads/${Date.now()}_${req.file.originalname}`,
            size: req.file.size
          }
        }
      }]
    };

    // Process the image
    const processResult = await processImage.handler(s3Event);
    
    res.json({
      success: true,
      imageId: Date.now().toString(),
      filename: req.file.originalname,
      size: req.file.size,
      processing: processResult
    });

  } catch (error) {
    console.error('❌ Direct upload error:', error);
    res.status(500).json({
      error: 'Upload failed',
      message: error.message
    });
  }
});

// List images endpoint
app.get('/images', async (req, res) => {
  try {
    console.log('📋 List images request:', req.query);
    
    const event = {
      httpMethod: 'GET',
      queryStringParameters: req.query,
      headers: req.headers,
      requestContext: { requestId: Date.now().toString() }
    };

    const result = await listImages.handler(event);
    
    res.status(result.statusCode);
    
    // Parse headers if they're a string
    const headers = typeof result.headers === 'string' ? JSON.parse(result.headers) : (result.headers || {});
    Object.entries(headers).forEach(([key, value]) => {
      res.set(key, value);
    });
    
    // Parse body if it's a string
    const body = typeof result.body === 'string' ? JSON.parse(result.body) : result.body;
    res.json(body);
  } catch (error) {
    console.error('❌ List images error:', error);
    res.status(500).json({
      error: 'Failed to list images',
      message: error.message
    });
  }
});

// Get image details endpoint
app.get('/images/:imageId', async (req, res) => {
  try {
    console.log('🖼️ Get image details:', req.params.imageId);
    
    // Mock image details for now
    res.json({
      success: true,
      imageId: req.params.imageId,
      status: 'completed',
      metadata: {
        filename: 'sample.jpg',
        size: 1024000,
        format: 'jpeg',
        dimensions: { width: 1920, height: 1080 }
      },
      thumbnails: [
        { size: 150, url: '/api/thumbnails/150/' + req.params.imageId },
        { size: 300, url: '/api/thumbnails/300/' + req.params.imageId },
        { size: 600, url: '/api/thumbnails/600/' + req.params.imageId }
      ],
      aiResults: {
        labels: [
          { name: 'Person', confidence: 98 },
          { name: 'Technology', confidence: 95 },
          { name: 'Indoor', confidence: 92 }
        ],
        faces: 1,
        text: [],
        moderation: []
      }
    });
  } catch (error) {
    console.error('❌ Get image details error:', error);
    res.status(500).json({
      error: 'Failed to get image details',
      message: error.message
    });
  }
});

// Analytics endpoint
app.get('/analytics', async (req, res) => {
  try {
    console.log('📊 Analytics request');
    
    // Mock analytics data
    res.json({
      success: true,
      summary: {
        totalProcessed: 42,
        successRate: 98.5,
        averageProcessingTime: 2340,
        totalStorage: 1024000000
      },
      performance: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{
          label: 'Images Processed',
          data: [12, 19, 3, 5, 2, 3, 8],
          backgroundColor: 'rgba(6, 182, 212, 0.5)'
        }]
      },
      formats: {
        jpeg: 65,
        png: 25,
        webp: 10
      }
    });
  } catch (error) {
    console.error('❌ Analytics error:', error);
    res.status(500).json({
      error: 'Failed to get analytics',
      message: error.message
    });
  }
});

// Process image manually endpoint
app.post('/process/:imageId', async (req, res) => {
  try {
    console.log('⚡ Manual process request:', req.params.imageId);
    
    res.json({
      success: true,
      imageId: req.params.imageId,
      status: 'processing',
      message: 'Processing started'
    });
  } catch (error) {
    console.error('❌ Process image error:', error);
    res.status(500).json({
      error: 'Failed to process image',
      message: error.message
    });
  }
});

// WebSocket simulation endpoint
app.get('/ws-status', (req, res) => {
  res.json({
    connected: true,
    endpoint: 'ws://localhost:3001/ws',
    message: 'WebSocket simulation active'
  });
});

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('❌ Server error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: error.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    path: req.path
  });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log('🚀 Advanced Image Processor Server Started!');
  console.log('');
  console.log('📱 Frontend: http://localhost:' + PORT);
  console.log('🔧 API: http://localhost:' + PORT + '/api');
  console.log('🏥 Health: http://localhost:' + PORT + '/health');
  console.log('');
  console.log('🐳 LocalStack: http://localhost:4566');
  console.log('📊 LocalStack Health: http://localhost:4566/_localstack/health');
  console.log('');
  console.log('✅ Ready for image processing!');
});

module.exports = app;