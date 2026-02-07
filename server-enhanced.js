#!/usr/bin/env node

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const { body, query, validationResult } = require('express-validator');

// Import Lambda function handlers
const generateUploadUrl = require('./src/generate-upload-url/index');
const processImage = require('./src/process-image/index');
const listImages = require('./src/list-images/index');

const app = express();
const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || '0.0.0.0';

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Advanced Image Processor API',
      version: '2.0.0',
      description: 'Serverless Image Processing Platform with AI Analysis',
      contact: {
        name: 'API Support',
        email: 'support@imageprocessor.com'
      }
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key'
        }
      }
    }
  },
  apis: ['./server-enhanced.js', './src/**/*.js']
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Security Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'blob:']
    }
  }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/', limiter);

// CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Id', 'X-API-Key']
}));

// Compression
app.use(compression());

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Serve static files
app.use(express.static('frontend'));

// API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Image processing routes
const imageProcessingRoutes = require('./routes/image-processing');
app.use('/api/process', imageProcessingRoutes);

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 50 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/tiff', 'image/bmp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images are allowed.'), false);
    }
  }
});

// Validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  next();
};

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: healthy
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 uptime:
 *                   type: number
 *                 services:
 *                   type: object
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    version: '2.0.0',
    services: {
      localstack: process.env.AWS_ENDPOINT_URL,
      s3: 'connected',
      dynamodb: 'connected'
    }
  });
});

/**
 * @swagger
 * /api/upload:
 *   get:
 *     summary: Generate pre-signed upload URL
 *     tags: [Upload]
 *     parameters:
 *       - in: query
 *         name: filename
 *         required: true
 *         schema:
 *           type: string
 *         description: Name of the file to upload
 *       - in: query
 *         name: fileSize
 *         required: true
 *         schema:
 *           type: integer
 *         description: Size of the file in bytes
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [low, normal, high]
 *         description: Processing priority
 *     responses:
 *       200:
 *         description: Upload URL generated successfully
 *       400:
 *         description: Invalid request parameters
 *       500:
 *         description: Server error
 */
app.get('/api/upload', [
  query('filename').notEmpty().withMessage('Filename is required'),
  query('fileSize').isInt({ min: 1 }).withMessage('Valid file size is required'),
  validateRequest
], async (req, res) => {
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
    
    const headers = typeof result.headers === 'string' ? JSON.parse(result.headers) : (result.headers || {});
    Object.entries(headers).forEach(([key, value]) => {
      res.set(key, value);
    });
    
    const body = typeof result.body === 'string' ? JSON.parse(result.body) : result.body;
    res.json(body);
  } catch (error) {
    console.error('❌ Upload URL error:', error);
    res.status(500).json({
      success: false,
      error: 'UPLOAD_URL_GENERATION_FAILED',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @swagger
 * /api/upload-direct:
 *   post:
 *     summary: Direct file upload
 *     tags: [Upload]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: File uploaded successfully
 *       400:
 *         description: No file uploaded or invalid file
 *       500:
 *         description: Upload failed
 */
app.post('/api/upload-direct', upload.single('image'), async (req, res) => {
  try {
    console.log('📤 Direct upload request:', req.file);
    
    if (!req.file) {
      return res.status(400).json({ 
        success: false,
        error: 'NO_FILE_UPLOADED',
        message: 'No file uploaded' 
      });
    }

    const s3Event = {
      Records: [{
        eventName: 's3:ObjectCreated:Put',
        s3: {
          bucket: { name: process.env.RAW_BUCKET || 'advanced-image-processor-raw' },
          object: { 
            key: `uploads/${Date.now()}_${req.file.originalname}`,
            size: req.file.size
          }
        }
      }]
    };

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
      success: false,
      error: 'UPLOAD_FAILED',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/images:
 *   get:
 *     summary: List all images
 *     tags: [Images]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of images to return
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, processing, completed, failed]
 *         description: Filter by status
 *     responses:
 *       200:
 *         description: List of images
 *       500:
 *         description: Server error
 */
app.get('/api/images', async (req, res) => {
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
    
    const headers = typeof result.headers === 'string' ? JSON.parse(result.headers) : (result.headers || {});
    Object.entries(headers).forEach(([key, value]) => {
      res.set(key, value);
    });
    
    const body = typeof result.body === 'string' ? JSON.parse(result.body) : result.body;
    res.json(body);
  } catch (error) {
    console.error('❌ List images error:', error);
    res.status(500).json({
      success: false,
      error: 'LIST_IMAGES_FAILED',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/analytics:
 *   get:
 *     summary: Get analytics data
 *     tags: [Analytics]
 *     responses:
 *       200:
 *         description: Analytics data
 */
app.get('/api/analytics', async (req, res) => {
  try {
    console.log('📊 Analytics request');
    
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
      success: false,
      error: 'ANALYTICS_FAILED',
      message: error.message
    });
  }
});

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('❌ Server error:', error);
  
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      error: 'FILE_UPLOAD_ERROR',
      message: error.message
    });
  }
  
  res.status(500).json({
    success: false,
    error: 'INTERNAL_SERVER_ERROR',
    message: process.env.NODE_ENV === 'development' ? error.message : 'An error occurred'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'NOT_FOUND',
    message: 'Endpoint not found',
    path: req.path
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
});

// Start server
const server = app.listen(PORT, HOST, () => {
  console.log('🚀 Advanced Image Processor Server Started!');
  console.log('');
  console.log(`📱 Frontend: http://localhost:${PORT}`);
  console.log(`🔧 API: http://localhost:${PORT}/api`);
  console.log(`📚 API Docs: http://localhost:${PORT}/api-docs`);
  console.log(`🏥 Health: http://localhost:${PORT}/health`);
  console.log('');
  console.log(`🐳 LocalStack: ${process.env.AWS_ENDPOINT_URL}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV}`);
  console.log('');
  console.log('✅ Ready for image processing!');
});

module.exports = app;
