#!/usr/bin/env node

const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: false
}));

// Enhanced CORS
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Id', 'X-Request-ID'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  }
});

app.use(limiter);

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logging
app.use((req, res, next) => {
  console.log(`🌐 ${new Date().toISOString()} - ${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent')?.substring(0, 50),
    userId: req.headers['x-user-id']
  });
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'api-gateway',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '2.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// Lambda API Proxy
const lambdaProxy = createProxyMiddleware({
  target: process.env.LAMBDA_API_URL || 'http://localhost:3002',
  changeOrigin: true,
  timeout: 60000,
  proxyTimeout: 60000,
  onError: (err, req, res) => {
    console.error('❌ Lambda API Proxy Error:', err.message);
    res.status(502).json({
      error: 'Lambda API unavailable',
      message: 'The Lambda API service is currently unavailable',
      timestamp: new Date().toISOString()
    });
  },
  onProxyReq: (proxyReq, req, res) => {
    // Add request ID for tracing
    const requestId = `gw_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    proxyReq.setHeader('X-Gateway-Request-ID', requestId);
    
    // Forward user context
    if (req.headers['x-user-id']) {
      proxyReq.setHeader('X-User-Id', req.headers['x-user-id']);
    }
  },
  onProxyRes: (proxyRes, req, res) => {
    // Add CORS headers to proxied responses
    proxyRes.headers['Access-Control-Allow-Origin'] = '*';
    proxyRes.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,DELETE,OPTIONS';
    proxyRes.headers['Access-Control-Allow-Headers'] = 'Content-Type,Authorization,X-User-Id,X-Request-ID';
  }
});

// Route all API requests to Lambda API
app.use('/api', lambdaProxy);
app.use('/upload', lambdaProxy);
app.use('/upload-direct', lambdaProxy);
app.use('/images', lambdaProxy);
app.use('/analytics', lambdaProxy);
app.use('/process', lambdaProxy);
app.use('/batch', lambdaProxy);
app.use('/search', lambdaProxy);
app.use('/user', lambdaProxy);
app.use('/admin', lambdaProxy);

// WebSocket status endpoint
app.get('/ws-status', async (req, res) => {
  try {
    const wsResponse = await fetch(`${process.env.WEBSOCKET_URL || 'http://localhost:3003'}/health`);
    const wsData = await wsResponse.json();
    
    res.json({
      websocket: {
        status: 'connected',
        endpoint: process.env.WS_ENDPOINT || 'ws://localhost:3003',
        ...wsData
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.json({
      websocket: {
        status: 'disconnected',
        endpoint: process.env.WS_ENDPOINT || 'ws://localhost:3003',
        error: error.message
      },
      timestamp: new Date().toISOString()
    });
  }
});

// System status aggregation
app.get('/system-status', async (req, res) => {
  const services = {};
  
  // Check Lambda API
  try {
    const lambdaResponse = await fetch(`${process.env.LAMBDA_API_URL || 'http://localhost:3002'}/health`);
    services.lambdaApi = await lambdaResponse.json();
  } catch (error) {
    services.lambdaApi = { status: 'error', error: error.message };
  }
  
  // Check WebSocket
  try {
    const wsResponse = await fetch(`${process.env.WEBSOCKET_URL || 'http://localhost:3003'}/health`);
    services.websocket = await wsResponse.json();
  } catch (error) {
    services.websocket = { status: 'error', error: error.message };
  }
  
  // Check LocalStack
  try {
    const localstackResponse = await fetch(`${process.env.LOCALSTACK_URL || 'http://localhost:4566'}/_localstack/health`);
    services.localstack = await localstackResponse.json();
  } catch (error) {
    services.localstack = { status: 'error', error: error.message };
  }
  
  res.json({
    gateway: {
      status: 'healthy',
      uptime: process.uptime(),
      version: '2.0.0'
    },
    services,
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('❌ API Gateway Error:', error);
  res.status(500).json({
    error: 'Internal gateway error',
    message: error.message,
    timestamp: new Date().toISOString(),
    requestId: req.headers['x-request-id']
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `Route ${req.method} ${req.path} not found`,
    availableRoutes: [
      'GET /health',
      'GET /system-status',
      'GET /ws-status',
      'ALL /api/*',
      'ALL /upload*',
      'ALL /images*',
      'ALL /analytics*'
    ],
    timestamp: new Date().toISOString()
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received, shutting down API Gateway gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT received, shutting down API Gateway gracefully');
  process.exit(0);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('🚀 API Gateway Started!');
  console.log('');
  console.log('🌐 Service: Advanced API Gateway');
  console.log('📡 Port:', PORT);
  console.log('🔄 Proxying to:');
  console.log('  - Lambda API:', process.env.LAMBDA_API_URL || 'http://localhost:3002');
  console.log('  - WebSocket:', process.env.WEBSOCKET_URL || 'http://localhost:3003');
  console.log('  - LocalStack:', process.env.LOCALSTACK_URL || 'http://localhost:4566');
  console.log('');
  console.log('✅ Ready to route requests!');
});

module.exports = app;