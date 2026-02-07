const request = require('supertest');
const app = require('../server');

describe('Server API Tests', () => {
  describe('GET /health', () => {
    it('should return healthy status', async () => {
      const res = await request(app).get('/health');
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('status', 'healthy');
      expect(res.body).toHaveProperty('timestamp');
      expect(res.body).toHaveProperty('services');
    });
  });

  describe('GET /api/analytics', () => {
    it('should return analytics data', async () => {
      const res = await request(app).get('/api/analytics');
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body).toHaveProperty('summary');
      expect(res.body).toHaveProperty('performance');
    });
  });

  describe('GET /api/upload', () => {
    it('should require filename parameter', async () => {
      const res = await request(app).get('/api/upload');
      expect(res.statusCode).toBe(400);
    });

    it('should generate upload URL with valid parameters', async () => {
      const res = await request(app)
        .get('/api/upload')
        .query({ filename: 'test.jpg', fileSize: 1000 });
      
      expect(res.statusCode).toBeLessThan(500);
    });
  });

  describe('POST /api/upload-direct', () => {
    it('should reject request without file', async () => {
      const res = await request(app).post('/api/upload-direct');
      expect(res.statusCode).toBe(400);
    });
  });

  describe('GET /api/images', () => {
    it('should return images list', async () => {
      const res = await request(app).get('/api/images');
      expect(res.statusCode).toBeLessThan(500);
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/unknown-route');
      expect(res.statusCode).toBe(404);
      expect(res.body).toHaveProperty('error');
    });
  });
});
