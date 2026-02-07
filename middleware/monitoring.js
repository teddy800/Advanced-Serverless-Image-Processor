const responseTime = require('response-time');

// Performance monitoring middleware
const performanceMonitoring = responseTime((req, res, time) => {
  const stat = {
    method: req.method,
    url: req.url,
    status: res.statusCode,
    responseTime: time.toFixed(2),
    timestamp: new Date().toISOString()
  };
  
  // Log slow requests (> 1000ms)
  if (time > 1000) {
    console.warn('⚠️ Slow request detected:', stat);
  }
  
  // Log to monitoring service (e.g., CloudWatch, DataDog)
  if (process.env.ENABLE_METRICS === 'true') {
    // Send metrics to monitoring service
    // Example: cloudwatch.putMetricData(...)
  }
});

// Request logging middleware
const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.url} ${res.statusCode} ${duration}ms`);
  });
  
  next();
};

// Error tracking middleware
const errorTracker = (error, req, res, next) => {
  // Log error details
  console.error('Error:', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString()
  });
  
  // Send to error tracking service (e.g., Sentry)
  if (process.env.SENTRY_DSN) {
    // Sentry.captureException(error);
  }
  
  next(error);
};

module.exports = {
  performanceMonitoring,
  requestLogger,
  errorTracker
};
