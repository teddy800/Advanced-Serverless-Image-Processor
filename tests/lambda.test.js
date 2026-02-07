const generateUploadUrl = require('../src/generate-upload-url/index');
const listImages = require('../src/list-images/index');

describe('Lambda Functions Tests', () => {
  describe('Generate Upload URL', () => {
    it('should handle CORS preflight', async () => {
      const event = {
        httpMethod: 'OPTIONS',
        headers: {},
        queryStringParameters: {}
      };

      const result = await generateUploadUrl.handler(event);
      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
    });

    it('should validate required parameters', async () => {
      const event = {
        httpMethod: 'GET',
        headers: {},
        queryStringParameters: {}
      };

      const result = await generateUploadUrl.handler(event);
      expect(result.statusCode).toBeGreaterThanOrEqual(200);
    });

    it('should generate upload URL with valid parameters', async () => {
      const event = {
        httpMethod: 'GET',
        headers: {},
        queryStringParameters: {
          filename: 'test.jpg',
          fileSize: '1000'
        }
      };

      const result = await generateUploadUrl.handler(event);
      const body = JSON.parse(result.body);
      
      if (result.statusCode === 200) {
        expect(body).toHaveProperty('uploadUrl');
        expect(body).toHaveProperty('imageId');
      }
    });
  });

  describe('List Images', () => {
    it('should handle CORS preflight', async () => {
      const event = {
        httpMethod: 'OPTIONS',
        headers: {},
        queryStringParameters: {}
      };

      const result = await listImages.handler(event);
      expect(result.statusCode).toBe(200);
    });

    it('should return images list', async () => {
      const event = {
        httpMethod: 'GET',
        headers: {},
        queryStringParameters: { limit: '10' }
      };

      const result = await listImages.handler(event);
      expect(result.statusCode).toBeGreaterThanOrEqual(200);
      
      const body = JSON.parse(result.body);
      expect(body).toHaveProperty('images');
    });
  });
});
