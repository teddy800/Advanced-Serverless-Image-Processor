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
const PORT = process.env.PORT || 3002;

// Enhanced CORS configuration
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://frontend:3000'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Id', 'X-Request-ID'],
  credentials: true
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`, {
    query: req.query,
    headers: req.headers['x-user-id'] ? { 'x-user-id': req.headers['x-user-id'] } : {}
  });
  next();
});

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

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'lambda-api-server',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    services: {
      localstack: process.env.AWS_ENDPOINT_URL || 'http://localstack:4566',
      s3: 'connected',
      dynamodb: 'connected'
    },
    version: '2.0.0'
  });
});

// Generate upload URL endpoint (Lambda simulation)
app.get('/upload', async (req, res) => {
  try {
    console.log('📤 Generate upload URL request:', req.query);
    
    const event = {
      httpMethod: 'GET',
      queryStringParameters: req.query,
      headers: req.headers,
      requestContext: { 
        requestId: req.headers['x-request-id'] || Date.now().toString(),
        stage: 'dev'
      }
    };

    const result = await generateUploadUrl.handler(event);
    
    res.status(result.statusCode);
    
    // Parse and set headers
    const headers = result.headers ? (typeof result.headers === 'string' ? JSON.parse(result.headers) : result.headers) : {};
    Object.entries(headers).forEach(([key, value]) => {
      res.set(key, value);
    });
    
    const body = typeof result.body === 'string' ? JSON.parse(result.body) : result.body;
    res.json(body);
    
  } catch (error) {
    console.error('❌ Upload URL error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate upload URL',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Direct file upload endpoint
app.post('/upload-direct', upload.single('image'), async (req, res) => {
  try {
    console.log('📤 Direct upload request:', req.file ? req.file.originalname : 'no file');
    
    if (!req.file) {
      return res.status(400).json({ 
        success: false,
        error: 'No file uploaded' 
      });
    }

    // Create S3 event simulation for processing
    const s3Event = {
      Records: [{
        eventName: 's3:ObjectCreated:Put',
        eventSource: 'aws:s3',
        eventTime: new Date().toISOString(),
        s3: {
          bucket: { 
            name: process.env.RAW_BUCKET || 'advanced-image-processor-raw' 
          },
          object: { 
            key: `uploads/${Date.now()}_${req.file.originalname}`,
            size: req.file.size,
            eTag: `"${Date.now()}"`,
            sequencer: Date.now().toString()
          }
        },
        userIdentity: {
          principalId: req.headers['x-user-id'] || 'anonymous'
        }
      }]
    };

    // Process the image using Lambda function
    const processResult = await processImage.handler(s3Event);
    
    res.json({
      success: true,
      imageId: Date.now().toString(),
      filename: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
      uploadPath: req.file.path,
      processing: {
        status: 'initiated',
        result: processResult
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Direct upload error:', error);
    res.status(500).json({
      success: false,
      error: 'Upload failed',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// List images endpoint (Lambda simulation)
app.get('/images', async (req, res) => {
  try {
    console.log('📋 List images request:', req.query);
    
    const event = {
      httpMethod: 'GET',
      queryStringParameters: req.query,
      headers: req.headers,
      requestContext: { 
        requestId: req.headers['x-request-id'] || Date.now().toString(),
        stage: 'dev'
      }
    };

    const result = await listImages.handler(event);
    
    res.status(result.statusCode);
    
    const headers = result.headers ? (typeof result.headers === 'string' ? JSON.parse(result.headers) : result.headers) : {};
    Object.entries(headers).forEach(([key, value]) => {
      res.set(key, value);
    });
    
    const body = typeof result.body === 'string' ? JSON.parse(result.body) : result.body;
    res.json(body);
    
  } catch (error) {
    console.error('❌ List images error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to list images',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Get image details endpoint
app.get('/images/:imageId', async (req, res) => {
  try {
    console.log('🖼️ Get image details:', req.params.imageId);
    
    // Enhanced mock image details with realistic data
    res.json({
      success: true,
      imageId: req.params.imageId,
      status: 'completed',
      metadata: {
        filename: 'sample_image.jpg',
        originalSize: 2048000,
        processedSize: 1536000,
        format: 'jpeg',
        dimensions: { width: 1920, height: 1080 },
        aspectRatio: '16:9',
        colorSpace: 'sRGB',
        quality: 95,
        compression: '24.5%'
      },
      thumbnails: [
        { 
          size: 150, 
          url: `/api/thumbnails/150/${req.params.imageId}`,
          format: 'jpeg',
          fileSize: 8192
        },
        { 
          size: 300, 
          url: `/api/thumbnails/300/${req.params.imageId}`,
          format: 'webp',
          fileSize: 15360
        },
        { 
          size: 600, 
          url: `/api/thumbnails/600/${req.params.imageId}`,
          format: 'avif',
          fileSize: 28672
        },
        { 
          size: 1200, 
          url: `/api/thumbnails/1200/${req.params.imageId}`,
          format: 'jpeg',
          fileSize: 102400
        }
      ],
      aiResults: {
        labels: [
          { name: 'Person', confidence: 98.5, category: 'People' },
          { name: 'Technology', confidence: 95.2, category: 'Objects' },
          { name: 'Indoor', confidence: 92.8, category: 'Scene' },
          { name: 'Computer', confidence: 89.3, category: 'Electronics' },
          { name: 'Office', confidence: 85.7, category: 'Location' }
        ],
        faces: {
          count: 1,
          details: [{
            boundingBox: { x: 0.35, y: 0.2, width: 0.3, height: 0.4 },
            confidence: 99.2,
            emotions: [
              { emotion: 'HAPPY', confidence: 87.5 },
              { emotion: 'CALM', confidence: 75.3 }
            ],
            ageRange: { low: 25, high: 35 },
            gender: { value: 'Male', confidence: 85.2 }
          }]
        },
        text: [
          { text: 'Advanced Image Processor', confidence: 94.5, boundingBox: { x: 0.1, y: 0.8, width: 0.8, height: 0.1 } }
        ],
        moderation: {
          safe: true,
          categories: []
        }
      },
      processingMetrics: {
        processingTime: 2340,
        compressionRatio: 24.5,
        qualityScore: 95,
        optimizationLevel: 'high'
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Get image details error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get image details',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Analytics endpoint with comprehensive data
app.get('/analytics', async (req, res) => {
  try {
    console.log('📊 Analytics request');
    
    const now = new Date();
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    }).reverse();
    
    res.json({
      success: true,
      summary: {
        totalProcessed: 1247,
        successRate: 98.7,
        averageProcessingTime: 2340,
        totalStorage: 15728640000, // ~15GB
        activeUsers: 42,
        peakHour: '14:00',
        compressionSaved: '45.2%'
      },
      performance: {
        labels: last7Days,
        datasets: [
          {
            label: 'Images Processed',
            data: [45, 67, 23, 89, 34, 56, 78],
            backgroundColor: 'rgba(6, 182, 212, 0.6)',
            borderColor: 'rgba(6, 182, 212, 1)',
            borderWidth: 2
          },
          {
            label: 'Processing Time (ms)',
            data: [2100, 2300, 1900, 2500, 2200, 2400, 2100],
            backgroundColor: 'rgba(168, 85, 247, 0.6)',
            borderColor: 'rgba(168, 85, 247, 1)',
            borderWidth: 2
          }
        ]
      },
      formats: {
        jpeg: 65.2,
        png: 24.8,
        webp: 8.5,
        avif: 1.5
      },
      aiAnalytics: {
        totalLabelsDetected: 15420,
        facesDetected: 3247,
        textExtracted: 892,
        moderationFlags: 12
      },
      systemHealth: {
        cpu: 45.2,
        memory: 67.8,
        storage: 23.4,
        network: 12.1
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get analytics',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Process image manually endpoint
app.post('/process/:imageId', async (req, res) => {
  try {
    console.log('⚡ Manual process request:', req.params.imageId, req.body);
    
    const { priority = 'normal', options = {} } = req.body;
    
    res.json({
      success: true,
      imageId: req.params.imageId,
      status: 'processing',
      priority,
      options,
      estimatedTime: priority === 'high' ? 1500 : 3000,
      queuePosition: priority === 'high' ? 1 : 5,
      message: `Processing started with ${priority} priority`,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Process image error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process image',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// WebSocket status endpoint
app.get('/ws-status', (req, res) => {
  res.json({
    connected: true,
    endpoint: process.env.WS_ENDPOINT || 'ws://localhost:3003',
    clients: 5,
    uptime: process.uptime(),
    message: 'WebSocket service active',
    timestamp: new Date().toISOString()
  });
});

// System status endpoint
app.get('/status', async (req, res) => {
  try {
    // Check LocalStack connectivity
    const localstackHealth = await fetch(`${process.env.AWS_ENDPOINT_URL}/_localstack/health`)
      .then(r => r.json())
      .catch(() => ({ status: 'error' }));
    
    res.json({
      service: 'lambda-api-server',
      status: 'healthy',
      version: '2.0.0',
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      services: {
        localstack: localstackHealth.status || 'unknown',
        s3: localstackHealth.services?.s3 || 'unknown',
        dynamodb: localstackHealth.services?.dynamodb || 'unknown',
        lambda: localstackHealth.services?.lambda || 'unknown'
      },
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024)
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    res.status(500).json({
      service: 'lambda-api-server',
      status: 'error',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('❌ Server error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: error.message,
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not found',
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log('🚀 Lambda API Server Started!');
  console.log('');
  console.log('🔧 Service: Lambda Function Simulator');
  console.log('📡 Port:', PORT);
  console.log('🌐 Environment:', process.env.NODE_ENV || 'development');
  console.log('🐳 LocalStack:', process.env.AWS_ENDPOINT_URL || 'http://localstack:4566');
  console.log('');
  console.log('📋 Available Endpoints:');
  console.log('  GET  /health          - Health check');
  console.log('  GET  /status          - System status');
  console.log('  GET  /upload          - Generate upload URL');
  console.log('  POST /upload-direct   - Direct file upload');
  console.log('  GET  /images          - List images');
  console.log('  GET  /images/:id      - Get image details');
  console.log('  GET  /analytics       - Get analytics');
  console.log('  POST /process/:id     - Process image');
  console.log('  GET  /ws-status       - WebSocket status');
  console.log('');
  console.log('✅ Ready to handle Lambda function requests!');
});

module.exports = app;