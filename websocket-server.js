#!/usr/bin/env node

const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
const server = createServer(app);

// Configure Socket.IO with CORS
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:3001"],
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

app.use(cors());
app.use(express.json());

// Store connected clients
const connectedClients = new Map();
const processingUpdates = new Map();

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'websocket-server',
    clients: connectedClients.size,
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);
  
  // Store client info
  connectedClients.set(socket.id, {
    id: socket.id,
    connectedAt: new Date().toISOString(),
    userId: null,
    rooms: new Set()
  });

  // Send welcome message
  socket.emit('connected', {
    message: 'Connected to Advanced Image Processor WebSocket',
    clientId: socket.id,
    timestamp: new Date().toISOString()
  });

  // Handle user identification
  socket.on('user:identify', (data) => {
    const client = connectedClients.get(socket.id);
    if (client) {
      client.userId = data.userId;
      console.log('👤 User identified:', data.userId, 'for client:', socket.id);
    }
  });

  // Handle room joining
  socket.on('room:join', (data) => {
    const { room } = data;
    socket.join(room);
    
    const client = connectedClients.get(socket.id);
    if (client) {
      client.rooms.add(room);
    }
    
    console.log('🏠 Client joined room:', room);
    socket.emit('room:joined', { room, timestamp: new Date().toISOString() });
  });

  // Handle room leaving
  socket.on('room:leave', (data) => {
    const { room } = data;
    socket.leave(room);
    
    const client = connectedClients.get(socket.id);
    if (client) {
      client.rooms.delete(room);
    }
    
    console.log('🚪 Client left room:', room);
    socket.emit('room:left', { room, timestamp: new Date().toISOString() });
  });

  // Handle processing status requests
  socket.on('processing:status:request', (data) => {
    const { imageId } = data;
    const status = processingUpdates.get(imageId) || {
      status: 'unknown',
      progress: 0,
      message: 'No processing information available'
    };
    
    socket.emit('processing:status:response', {
      imageId,
      ...status,
      timestamp: new Date().toISOString()
    });
  });

  // Handle system status requests
  socket.on('system:status:request', () => {
    socket.emit('system:status:response', {
      status: 'online',
      services: {
        websocket: 'healthy',
        localstack: 'connected',
        lambda: 'active'
      },
      metrics: {
        connectedClients: connectedClients.size,
        uptime: process.uptime(),
        memory: process.memoryUsage()
      },
      timestamp: new Date().toISOString()
    });
  });

  // Handle analytics requests
  socket.on('analytics:request', () => {
    socket.emit('analytics:response', {
      realTimeData: {
        activeConnections: connectedClients.size,
        processingQueue: processingUpdates.size,
        systemLoad: Math.random() * 100,
        throughput: Math.floor(Math.random() * 50) + 10
      },
      timestamp: new Date().toISOString()
    });
  });

  // Handle disconnect
  socket.on('disconnect', (reason) => {
    console.log('🔌 Client disconnected:', socket.id, 'Reason:', reason);
    connectedClients.delete(socket.id);
  });

  // Handle errors
  socket.on('error', (error) => {
    console.error('❌ Socket error:', error);
  });
});

// Simulate processing updates
setInterval(() => {
  if (connectedClients.size > 0) {
    // Broadcast system metrics
    io.emit('system:metrics:update', {
      cpu: Math.random() * 100,
      memory: Math.random() * 100,
      network: Math.random() * 100,
      activeProcessing: Math.floor(Math.random() * 5),
      timestamp: new Date().toISOString()
    });
  }
}, 5000);

const PORT = process.env.PORT || 3003;

server.listen(PORT, '0.0.0.0', () => {
  console.log('🚀 WebSocket Server Started!');
  console.log('');
  console.log('🔌 Service: Real-time WebSocket Server');
  console.log('📡 Port:', PORT);
  console.log('🌐 Environment:', process.env.NODE_ENV || 'development');
  console.log('');
  console.log('✅ Ready for real-time connections!');
});

module.exports = { app, server, io };