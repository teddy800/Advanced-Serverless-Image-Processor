#!/usr/bin/env node

const { S3Client, CreateBucketCommand, PutBucketCorsCommand } = require("@aws-sdk/client-s3");
const { DynamoDBClient, CreateTableCommand } = require("@aws-sdk/client-dynamodb");
const { LambdaClient, CreateFunctionCommand, UpdateFunctionCodeCommand } = require("@aws-sdk/client-lambda");
const { APIGatewayClient, CreateRestApiCommand, CreateResourceCommand, PutMethodCommand, PutIntegrationCommand } = require("@aws-sdk/client-api-gateway");
const fs = require('fs');
const path = require('path');

// LocalStack configuration
const LOCALSTACK_ENDPOINT = 'http://localhost:4566';
const AWS_CONFIG = {
  endpoint: LOCALSTACK_ENDPOINT,
  region: 'us-east-1',
  credentials: {
    accessKeyId: 'test',
    secretAccessKey: 'test'
  },
  forcePathStyle: true
};

const s3Client = new S3Client(AWS_CONFIG);
const dynamoClient = new DynamoDBClient(AWS_CONFIG);
const lambdaClient = new LambdaClient(AWS_CONFIG);
const apiGatewayClient = new APIGatewayClient(AWS_CONFIG);

async function setupLocalStack() {
  console.log('🚀 Setting up LocalStack resources...');

  try {
    // Create S3 buckets
    await createS3Buckets();
    
    // Create DynamoDB tables
    await createDynamoTables();
    
    // Create Lambda functions
    await createLambdaFunctions();
    
    // Create API Gateway
    await createApiGateway();
    
    console.log('✅ LocalStack setup completed successfully!');
    console.log('🌐 Frontend: http://localhost:3000');
    console.log('🔧 API: http://localhost:4566');
    console.log('📊 LocalStack Health: http://localhost:4566/_localstack/health');
    
  } catch (error) {
    console.error('❌ Setup failed:', error);
  }
}

async function createS3Buckets() {
  console.log('📦 Creating S3 buckets...');
  
  const buckets = [
    'advanced-image-processor-raw',
    'advanced-image-processor-processed',
    'advanced-image-processor-analytics'
  ];

  for (const bucket of buckets) {
    try {
      await s3Client.send(new CreateBucketCommand({ Bucket: bucket }));
      console.log(`✅ Created bucket: ${bucket}`);
      
      // Set CORS for raw bucket
      if (bucket.includes('raw')) {
        await s3Client.send(new PutBucketCorsCommand({
          Bucket: bucket,
          CORSConfiguration: {
            CORSRules: [{
              AllowedHeaders: ['*'],
              AllowedMethods: ['GET', 'PUT', 'POST', 'DELETE', 'HEAD'],
              AllowedOrigins: ['*'],
              ExposeHeaders: ['ETag'],
              MaxAgeSeconds: 3600
            }]
          }
        }));
        console.log(`✅ CORS configured for: ${bucket}`);
      }
    } catch (error) {
      if (error.name !== 'BucketAlreadyOwnedByYou') {
        console.warn(`⚠️ Bucket ${bucket}:`, error.message);
      }
    }
  }
}

async function createDynamoTables() {
  console.log('🗄️ Creating DynamoDB tables...');
  
  const tables = [
    {
      TableName: 'AdvancedImageMetadata',
      KeySchema: [{ AttributeName: 'imageId', KeyType: 'HASH' }],
      AttributeDefinitions: [
        { AttributeName: 'imageId', AttributeType: 'S' },
        { AttributeName: 'userId', AttributeType: 'S' },
        { AttributeName: 'createdAt', AttributeType: 'S' },
        { AttributeName: 'status', AttributeType: 'S' }
      ],
      BillingMode: 'PAY_PER_REQUEST',
      GlobalSecondaryIndexes: [
        {
          IndexName: 'UserIndex',
          KeySchema: [
            { AttributeName: 'userId', KeyType: 'HASH' },
            { AttributeName: 'createdAt', KeyType: 'RANGE' }
          ],
          Projection: { ProjectionType: 'ALL' }
        },
        {
          IndexName: 'StatusIndex',
          KeySchema: [
            { AttributeName: 'status', KeyType: 'HASH' },
            { AttributeName: 'createdAt', KeyType: 'RANGE' }
          ],
          Projection: { ProjectionType: 'ALL' }
        }
      ]
    },
    {
      TableName: 'ImageAnalytics',
      KeySchema: [{ AttributeName: 'analyticsId', KeyType: 'HASH' }],
      AttributeDefinitions: [
        { AttributeName: 'analyticsId', AttributeType: 'S' },
        { AttributeName: 'imageId', AttributeType: 'S' },
        { AttributeName: 'timestamp', AttributeType: 'S' }
      ],
      BillingMode: 'PAY_PER_REQUEST',
      GlobalSecondaryIndexes: [
        {
          IndexName: 'ImageIndex',
          KeySchema: [
            { AttributeName: 'imageId', KeyType: 'HASH' },
            { AttributeName: 'timestamp', KeyType: 'RANGE' }
          ],
          Projection: { ProjectionType: 'ALL' }
        }
      ]
    }
  ];

  for (const table of tables) {
    try {
      await dynamoClient.send(new CreateTableCommand(table));
      console.log(`✅ Created table: ${table.TableName}`);
    } catch (error) {
      if (error.name !== 'ResourceInUseException') {
        console.warn(`⚠️ Table ${table.TableName}:`, error.message);
      }
    }
  }
}

async function createLambdaFunctions() {
  console.log('⚡ Creating Lambda functions...');
  
  // Note: In LocalStack, we'll use direct HTTP endpoints instead of Lambda
  // The actual Lambda functions are handled by the Express server
  console.log('✅ Lambda functions will be handled by Express server endpoints');
}

async function createApiGateway() {
  console.log('🌐 Setting up API Gateway...');
  
  try {
    const api = await apiGatewayClient.send(new CreateRestApiCommand({
      name: 'advanced-image-processor-api',
      description: 'Advanced Image Processor API'
    }));
    
    console.log(`✅ Created API Gateway: ${api.id}`);
  } catch (error) {
    console.warn('⚠️ API Gateway:', error.message);
  }
}

// Run setup
if (require.main === module) {
  setupLocalStack();
}

module.exports = { setupLocalStack };