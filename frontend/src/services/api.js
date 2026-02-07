import axios from 'axios';

// API Configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';
const LAMBDA_API_URL = process.env.REACT_APP_LAMBDA_API_URL || 'http://localhost:3002';
const LOCALSTACK_URL = process.env.REACT_APP_LOCALSTACK_URL || 'http://localhost:4566';

// Create axios instances
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const lambdaClient = axios.create({
  baseURL: LAMBDA_API_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptors
apiClient.interceptors.request.use(
  (config) => {
    // Add user ID to headers
    const userId = localStorage.getItem('userId') || `user_${Date.now()}`;
    localStorage.setItem('userId', userId);
    config.headers['X-User-Id'] = userId;
    config.headers['X-Request-ID'] = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log(`🔄 API Request: ${config.method?.toUpperCase()} ${config.url}`, {
      params: config.params,
      data: config.data ? 'Data included' : 'No data',
    });
    
    return config;
  },
  (error) => {
    console.error('❌ Request interceptor error:', error);
    return Promise.reject(error);
  }
);

lambdaClient.interceptors.request.use(
  (config) => {
    const userId = localStorage.getItem('userId') || `user_${Date.now()}`;
    localStorage.setItem('userId', userId);
    config.headers['X-User-Id'] = userId;
    config.headers['X-Request-ID'] = `lambda_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log(`⚡ Lambda Request: ${config.method?.toUpperCase()} ${config.url}`, {
      params: config.params,
      data: config.data ? 'Data included' : 'No data',
    });
    
    return config;
  },
  (error) => {
    console.error('❌ Lambda request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptors
const handleResponse = (response) => {
  console.log(`✅ Response: ${response.status} ${response.config.url}`, {
    data: response.data,
  });
  return response.data;
};

const handleError = (error) => {
  const errorInfo = {
    message: error.message,
    status: error.response?.status,
    statusText: error.response?.statusText,
    url: error.config?.url,
    method: error.config?.method?.toUpperCase(),
  };
  
  console.error('❌ API Error:', errorInfo, error.response?.data);
  
  // Transform error for consistent handling
  const transformedError = {
    ...errorInfo,
    data: error.response?.data,
    isNetworkError: !error.response,
    isServerError: error.response?.status >= 500,
    isClientError: error.response?.status >= 400 && error.response?.status < 500,
  };
  
  return Promise.reject(transformedError);
};

apiClient.interceptors.response.use(handleResponse, handleError);
lambdaClient.interceptors.response.use(handleResponse, handleError);

// API Service Class
class ApiService {
  // Health and Status
  async getHealth() {
    return lambdaClient.get('/health');
  }
  
  async getSystemStatus() {
    return lambdaClient.get('/status');
  }
  
  async getLocalStackHealth() {
    try {
      const response = await axios.get(`${LOCALSTACK_URL}/_localstack/health`, { timeout: 5000 });
      return response.data;
    } catch (error) {
      console.warn('LocalStack health check failed:', error.message);
      return { status: 'error', services: {} };
    }
  }
  
  // Image Upload and Processing
  async generateUploadUrl(filename, fileSize, options = {}) {
    const params = {
      filename,
      fileSize,
      priority: options.priority || 'normal',
      contentType: options.contentType || 'image/jpeg',
      ...options,
    };
    
    return lambdaClient.get('/upload', { params });
  }
  
  async uploadImageDirect(file, options = {}) {
    const formData = new FormData();
    formData.append('image', file);
    
    // Add options to form data
    Object.entries(options).forEach(([key, value]) => {
      formData.append(key, value);
    });
    
    return lambdaClient.post('/upload-direct', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: options.onProgress,
    });
  }
  
  async uploadToS3(uploadUrl, file, options = {}) {
    return axios.put(uploadUrl, file, {
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
      },
      onUploadProgress: options.onProgress,
    });
  }
  
  // Image Management
  async getImages(filters = {}) {
    const params = {
      limit: filters.limit || 20,
      status: filters.status,
      userId: filters.userId,
      search: filters.search,
      sortBy: filters.sortBy || 'createdAt',
      sortOrder: filters.sortOrder || 'desc',
      lastKey: filters.lastKey,
      ...filters,
    };
    
    return lambdaClient.get('/images', { params });
  }
  
  async getImageDetails(imageId) {
    return lambdaClient.get(`/images/${imageId}`);
  }
  
  async processImage(imageId, options = {}) {
    return lambdaClient.post(`/process/${imageId}`, {
      priority: options.priority || 'normal',
      options: {
        thumbnailSizes: options.thumbnailSizes || [150, 300, 600, 1200],
        outputFormats: options.outputFormats || ['jpeg', 'webp'],
        quality: options.quality || 85,
        enableAI: options.enableAI !== false,
        enableFaceDetection: options.enableFaceDetection !== false,
        enableTextExtraction: options.enableTextExtraction !== false,
        enableContentModeration: options.enableContentModeration !== false,
        ...options,
      },
    });
  }
  
  async deleteImage(imageId) {
    return lambdaClient.delete(`/images/${imageId}`);
  }
  
  // Analytics
  async getAnalytics(timeRange = '7d') {
    const params = { timeRange };
    return lambdaClient.get('/analytics', { params });
  }
  
  async getProcessingMetrics() {
    return lambdaClient.get('/analytics/processing');
  }
  
  async getStorageMetrics() {
    return lambdaClient.get('/analytics/storage');
  }
  
  async getAIMetrics() {
    return lambdaClient.get('/analytics/ai');
  }
  
  // WebSocket Status
  async getWebSocketStatus() {
    return lambdaClient.get('/ws-status');
  }
  
  // Batch Operations
  async batchProcess(imageIds, options = {}) {
    return lambdaClient.post('/batch/process', {
      imageIds,
      options,
    });
  }
  
  async batchDelete(imageIds) {
    return lambdaClient.post('/batch/delete', {
      imageIds,
    });
  }
  
  async batchDownload(imageIds, format = 'zip') {
    return lambdaClient.post('/batch/download', {
      imageIds,
      format,
    }, {
      responseType: 'blob',
    });
  }
  
  // Advanced Features
  async getFaceDetectionResults(imageId) {
    return lambdaClient.get(`/images/${imageId}/faces`);
  }
  
  async getTextExtractionResults(imageId) {
    return lambdaClient.get(`/images/${imageId}/text`);
  }
  
  async getModerationResults(imageId) {
    return lambdaClient.get(`/images/${imageId}/moderation`);
  }
  
  async getImageThumbnails(imageId) {
    return lambdaClient.get(`/images/${imageId}/thumbnails`);
  }
  
  async getImageMetadata(imageId) {
    return lambdaClient.get(`/images/${imageId}/metadata`);
  }
  
  // Quality Analysis
  async analyzeImageQuality(imageId) {
    return lambdaClient.post(`/images/${imageId}/analyze-quality`);
  }
  
  async optimizeImage(imageId, options = {}) {
    return lambdaClient.post(`/images/${imageId}/optimize`, options);
  }
  
  // Search and Filtering
  async searchImages(query, filters = {}) {
    const params = {
      q: query,
      ...filters,
    };
    return lambdaClient.get('/search/images', { params });
  }
  
  async searchByLabels(labels) {
    return lambdaClient.post('/search/labels', { labels });
  }
  
  async searchByFaces(faceId) {
    return lambdaClient.get(`/search/faces/${faceId}`);
  }
  
  // User Management
  async getUserProfile() {
    return lambdaClient.get('/user/profile');
  }
  
  async updateUserPreferences(preferences) {
    return lambdaClient.put('/user/preferences', preferences);
  }
  
  async getUserUsageStats() {
    return lambdaClient.get('/user/usage');
  }
  
  // System Administration
  async getSystemLogs(level = 'info', limit = 100) {
    const params = { level, limit };
    return lambdaClient.get('/admin/logs', { params });
  }
  
  async getSystemMetrics() {
    return lambdaClient.get('/admin/metrics');
  }
  
  async clearCache() {
    return lambdaClient.post('/admin/cache/clear');
  }
  
  // Utility Methods
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
  
  generateImageUrl(imageId, size = 'original') {
    if (size === 'original') {
      return `${LAMBDA_API_URL}/images/${imageId}/download`;
    }
    return `${LAMBDA_API_URL}/images/${imageId}/thumbnail/${size}`;
  }
  
  generateThumbnailUrl(imageId, size) {
    return `${LAMBDA_API_URL}/thumbnails/${size}/${imageId}`;
  }
  
  isValidImageFormat(file) {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/tiff', 'image/bmp'];
    return validTypes.includes(file.type);
  }
  
  isValidImageSize(file, maxSize = 50 * 1024 * 1024) { // 50MB default
    return file.size <= maxSize;
  }
}

// Create and export singleton instance
const apiService = new ApiService();

export default apiService;

// Export individual clients for advanced usage
export { apiClient, lambdaClient, API_BASE_URL, LAMBDA_API_URL, LOCALSTACK_URL };