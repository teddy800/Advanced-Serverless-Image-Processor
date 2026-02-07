import { io } from 'socket.io-client';
import { useAppStore } from '../store/appStore';
import toast from 'react-hot-toast';

class WebSocketService {
  constructor() {
    this.socket = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.isConnecting = false;
    this.listeners = new Map();
    
    // Get WebSocket URL from environment or default
    this.wsUrl = process.env.REACT_APP_WS_URL || 'ws://localhost:3003';
  }
  
  connect() {
    if (this.socket?.connected || this.isConnecting) {
      console.log('🔌 WebSocket already connected or connecting');
      return;
    }
    
    this.isConnecting = true;
    console.log('🔌 Connecting to WebSocket:', this.wsUrl);
    
    this.socket = io(this.wsUrl, {
      transports: ['websocket', 'polling'],
      timeout: 10000,
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: this.reconnectDelay,
      reconnectionDelayMax: 5000,
      maxHttpBufferSize: 1e8, // 100MB
      pingTimeout: 60000,
      pingInterval: 25000,
    });
    
    this.setupEventListeners();
  }
  
  setupEventListeners() {
    if (!this.socket) return;
    
    // Connection events
    this.socket.on('connect', () => {
      console.log('✅ WebSocket connected:', this.socket.id);
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      
      // Update store
      useAppStore.getState().setWsConnected(true);
      useAppStore.getState().resetWsReconnectAttempts();
      
      // Show success toast
      toast.success('Real-time connection established', {
        id: 'ws-connected',
        duration: 2000,
      });
      
      // Send user identification
      const userId = localStorage.getItem('userId');
      if (userId) {
        this.socket.emit('user:identify', { userId });
      }
    });
    
    this.socket.on('disconnect', (reason) => {
      console.log('🔌 WebSocket disconnected:', reason);
      this.isConnecting = false;
      
      // Update store
      useAppStore.getState().setWsConnected(false);
      
      // Show warning toast
      toast.error('Real-time connection lost', {
        id: 'ws-disconnected',
        duration: 3000,
      });
    });
    
    this.socket.on('connect_error', (error) => {
      console.error('❌ WebSocket connection error:', error);
      this.isConnecting = false;
      this.reconnectAttempts++;
      
      // Update store
      useAppStore.getState().incrementWsReconnectAttempts();
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        toast.error('Failed to establish real-time connection', {
          id: 'ws-error',
          duration: 5000,
        });
      }
    });
    
    this.socket.on('reconnect', (attemptNumber) => {
      console.log('🔄 WebSocket reconnected after', attemptNumber, 'attempts');
      toast.success('Real-time connection restored', {
        id: 'ws-reconnected',
        duration: 2000,
      });
    });
    
    this.socket.on('reconnect_attempt', (attemptNumber) => {
      console.log('🔄 WebSocket reconnection attempt:', attemptNumber);
    });
    
    this.socket.on('reconnect_error', (error) => {
      console.error('❌ WebSocket reconnection error:', error);
    });
    
    this.socket.on('reconnect_failed', () => {
      console.error('❌ WebSocket reconnection failed');
      toast.error('Unable to restore real-time connection', {
        id: 'ws-reconnect-failed',
        duration: 5000,
      });
    });
    
    // Application-specific events
    this.setupApplicationEvents();
  }
  
  setupApplicationEvents() {
    if (!this.socket) return;
    
    // Image processing events
    this.socket.on('image:processing:started', (data) => {
      console.log('🎯 Image processing started:', data);
      
      const store = useAppStore.getState();
      store.updateProcessingItem(data.imageId, {
        status: 'processing',
        progress: 0,
        startedAt: data.timestamp,
      });
      
      toast.success(`Processing started: ${data.filename}`, {
        duration: 3000,
      });
    });
    
    this.socket.on('image:processing:progress', (data) => {
      console.log('📊 Image processing progress:', data);
      
      const store = useAppStore.getState();
      store.updateProcessingItem(data.imageId, {
        progress: data.progress,
        currentStep: data.step,
        estimatedTimeRemaining: data.eta,
      });
      
      // Emit to custom listeners
      this.emit('processing:progress', data);
    });
    
    this.socket.on('image:processing:completed', (data) => {
      console.log('✅ Image processing completed:', data);
      
      const store = useAppStore.getState();
      store.updateProcessingItem(data.imageId, {
        status: 'completed',
        progress: 100,
        completedAt: data.timestamp,
        results: data.results,
      });
      
      // Add to images gallery
      if (data.imageData) {
        store.addImage(data.imageData);
      }
      
      // Update stats
      store.updateProcessingStats({
        completed: store.processingStats.completed + 1,
      });
      
      toast.success(`Processing completed: ${data.filename}`, {
        duration: 4000,
      });
      
      // Emit to custom listeners
      this.emit('processing:completed', data);
    });
    
    this.socket.on('image:processing:failed', (data) => {
      console.error('❌ Image processing failed:', data);
      
      const store = useAppStore.getState();
      store.updateProcessingItem(data.imageId, {
        status: 'failed',
        error: data.error,
        failedAt: data.timestamp,
      });
      
      // Update stats
      store.updateProcessingStats({
        failed: store.processingStats.failed + 1,
      });
      
      toast.error(`Processing failed: ${data.filename}`, {
        duration: 5000,
      });
      
      // Emit to custom listeners
      this.emit('processing:failed', data);
    });
    
    // System status events
    this.socket.on('system:status:update', (data) => {
      console.log('📊 System status update:', data);
      
      const store = useAppStore.getState();
      store.updateSystemStatus(data);
      
      // Emit to custom listeners
      this.emit('system:status', data);
    });
    
    // Analytics events
    this.socket.on('analytics:update', (data) => {
      console.log('📈 Analytics update:', data);
      
      const store = useAppStore.getState();
      store.updateAnalytics(data);
      
      // Emit to custom listeners
      this.emit('analytics:update', data);
    });
    
    // Queue events
    this.socket.on('queue:update', (data) => {
      console.log('📋 Queue update:', data);
      
      // Emit to custom listeners
      this.emit('queue:update', data);
    });
    
    // User-specific events
    this.socket.on('user:notification', (data) => {
      console.log('🔔 User notification:', data);
      
      // Show notification toast
      const toastType = data.type || 'info';
      const toastMethod = toast[toastType] || toast;
      
      toastMethod(data.message, {
        duration: data.duration || 4000,
      });
      
      // Emit to custom listeners
      this.emit('user:notification', data);
    });
    
    // Error events
    this.socket.on('error', (error) => {
      console.error('❌ WebSocket error:', error);
      
      toast.error('Real-time connection error', {
        duration: 3000,
      });
    });
  }
  
  disconnect() {
    if (this.socket) {
      console.log('🔌 Disconnecting WebSocket');
      this.socket.disconnect();
      this.socket = null;
      this.isConnecting = false;
      
      // Update store
      useAppStore.getState().setWsConnected(false);
    }
  }
  
  // Custom event system
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
    
    return () => {
      this.off(event, callback);
    };
  }
  
  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
    }
  }
  
  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('❌ WebSocket listener error:', error);
        }
      });
    }
  }
  
  // Send events to server
  send(event, data) {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    } else {
      console.warn('⚠️ WebSocket not connected, cannot send:', event);
    }
  }
  
  // Utility methods
  isConnected() {
    return this.socket?.connected || false;
  }
  
  getConnectionId() {
    return this.socket?.id || null;
  }
  
  getReconnectAttempts() {
    return this.reconnectAttempts;
  }
  
  // Application-specific methods
  joinRoom(room) {
    this.send('room:join', { room });
  }
  
  leaveRoom(room) {
    this.send('room:leave', { room });
  }
  
  subscribeToImage(imageId) {
    this.send('image:subscribe', { imageId });
  }
  
  unsubscribeFromImage(imageId) {
    this.send('image:unsubscribe', { imageId });
  }
  
  requestProcessingUpdate(imageId) {
    this.send('processing:status:request', { imageId });
  }
  
  requestSystemStatus() {
    this.send('system:status:request');
  }
  
  requestAnalyticsUpdate() {
    this.send('analytics:request');
  }
}

// Create and export singleton instance
const wsService = new WebSocketService();

export default wsService;

// React hook for WebSocket
export const useWebSocket = () => {
  const { wsConnected } = useAppStore();
  
  return {
    connected: wsConnected,
    connect: () => wsService.connect(),
    disconnect: () => wsService.disconnect(),
    on: (event, callback) => wsService.on(event, callback),
    off: (event, callback) => wsService.off(event, callback),
    send: (event, data) => wsService.send(event, data),
    isConnected: () => wsService.isConnected(),
    getConnectionId: () => wsService.getConnectionId(),
    
    // Application-specific methods
    joinRoom: (room) => wsService.joinRoom(room),
    leaveRoom: (room) => wsService.leaveRoom(room),
    subscribeToImage: (imageId) => wsService.subscribeToImage(imageId),
    unsubscribeFromImage: (imageId) => wsService.unsubscribeFromImage(imageId),
    requestProcessingUpdate: (imageId) => wsService.requestProcessingUpdate(imageId),
    requestSystemStatus: () => wsService.requestSystemStatus(),
    requestAnalyticsUpdate: () => wsService.requestAnalyticsUpdate(),
  };
};