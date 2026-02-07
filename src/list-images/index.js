const { DynamoDBClient, ScanCommand, QueryCommand } = require("@aws-sdk/client-dynamodb");
const { S3Client, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

// Initialize AWS clients with LocalStack endpoint
const getEndpoint = () => process.env.AWS_ENDPOINT_URL || "http://localhost:4566";

const awsConfig = {
  endpoint: getEndpoint(),
  forcePathStyle: true,
  region: process.env.AWS_DEFAULT_REGION || "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test'
  }
};

const dynamoClient = new DynamoDBClient(awsConfig);

const s3Client = new S3Client(awsConfig);

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-User-Id",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Content-Type": "application/json"
};

exports.handler = async (event) => {
  console.log("📋 List Images Event:", JSON.stringify(event, null, 2));

  try {
    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
      return {
        statusCode: 200,
        headers: CORS_HEADERS,
        body: JSON.stringify({ message: "CORS preflight successful" })
      };
    }

    const queryParams = event.queryStringParameters || {};
    const headers = event.headers || {};
    
    // Extract query parameters
    const userId = headers['x-user-id'] || queryParams.userId;
    const status = queryParams.status;
    const tags = queryParams.tags ? queryParams.tags.split(',') : null;
    const limit = parseInt(queryParams.limit || '20');
    const lastKey = queryParams.lastKey;
    const sortBy = queryParams.sortBy || 'createdAt';
    const sortOrder = queryParams.sortOrder || 'desc';
    const search = queryParams.search;

    let scanParams = {
      TableName: process.env.METADATA_TABLE || "AdvancedImageMetadata",
      Limit: Math.min(limit, 100) // Cap at 100 items
    };

    // Add filters
    let filterExpressions = [];
    let expressionAttributeNames = {};
    let expressionAttributeValues = {};

    if (userId) {
      filterExpressions.push('#userId = :userId');
      expressionAttributeNames['#userId'] = 'userId';
      expressionAttributeValues[':userId'] = { S: userId };
    }

    if (status) {
      filterExpressions.push('#status = :status');
      expressionAttributeNames['#status'] = 'status';
      expressionAttributeValues[':status'] = { S: status };
    }

    if (tags && tags.length > 0) {
      tags.forEach((tag, index) => {
        filterExpressions.push(`contains(tags, :tag${index})`);
        expressionAttributeValues[`:tag${index}`] = { S: tag };
      });
    }

    if (search) {
      filterExpressions.push('contains(originalFilename, :search)');
      expressionAttributeValues[':search'] = { S: search };
    }

    if (filterExpressions.length > 0) {
      scanParams.FilterExpression = filterExpressions.join(' AND ');
      scanParams.ExpressionAttributeNames = expressionAttributeNames;
      scanParams.ExpressionAttributeValues = expressionAttributeValues;
    }

    if (lastKey) {
      try {
        scanParams.ExclusiveStartKey = JSON.parse(Buffer.from(lastKey, 'base64').toString());
      } catch (error) {
        console.warn("Invalid lastKey provided:", error.message);
      }
    }

    // Execute scan
    const result = await dynamoClient.send(new ScanCommand(scanParams));

    // Process and enrich results
    const images = await Promise.all(
      (result.Items || []).map(async (item) => {
        const imageData = {
          imageId: item.imageId?.S,
          userId: item.userId?.S,
          originalFilename: item.originalFilename?.S,
          status: item.status?.S,
          createdAt: item.createdAt?.S,
          updatedAt: item.updatedAt?.S,
          tags: item.tags?.SS || [],
          contentType: item.contentType?.S,
          fileSize: parseInt(item.fileSize?.N || '0'),
          imageInfo: item.imageInfo ? JSON.parse(item.imageInfo.S) : null,
          aiResults: item.aiResults ? JSON.parse(item.aiResults.S) : null,
          processingMetrics: item.processingMetrics ? JSON.parse(item.processingMetrics.S) : null,
          qualityScores: item.qualityScores ? JSON.parse(item.qualityScores.S) : null
        };

        // Generate signed URLs for thumbnails
        if (item.thumbnails?.L) {
          imageData.thumbnails = await Promise.all(
            item.thumbnails.L.map(async (thumb) => {
              const thumbData = JSON.parse(thumb.S);
              try {
                const signedUrl = await getSignedUrl(
                  s3Client,
                  new GetObjectCommand({
                    Bucket: process.env.PROCESSED_BUCKET || "advanced-image-processor-processed",
                    Key: thumbData.key
                  }),
                  { expiresIn: 3600 } // 1 hour
                );
                return { ...thumbData, signedUrl };
              } catch (error) {
                console.warn(`Failed to generate signed URL for thumbnail: ${thumbData.key}`);
                return thumbData;
              }
            })
          );
        }

        return imageData;
      })
    );

    // Sort results
    images.sort((a, b) => {
      const aValue = a[sortBy];
      const bValue = b[sortBy];
      
      if (sortOrder === 'desc') {
        return bValue > aValue ? 1 : -1;
      } else {
        return aValue > bValue ? 1 : -1;
      }
    });

    // Prepare pagination info
    const nextKey = result.LastEvaluatedKey 
      ? Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString('base64')
      : null;

    // Generate summary statistics
    const summary = {
      totalReturned: images.length,
      hasMore: !!nextKey,
      statusCounts: images.reduce((acc, img) => {
        acc[img.status] = (acc[img.status] || 0) + 1;
        return acc;
      }, {}),
      averageFileSize: images.length > 0 
        ? Math.round(images.reduce((sum, img) => sum + img.fileSize, 0) / images.length)
        : 0,
      totalFileSize: images.reduce((sum, img) => sum + img.fileSize, 0),
      formats: [...new Set(images.map(img => img.imageInfo?.format).filter(Boolean))],
      averageProcessingTime: images.length > 0 && images.some(img => img.processingMetrics?.processingTime)
        ? Math.round(images
            .filter(img => img.processingMetrics?.processingTime)
            .reduce((sum, img) => sum + img.processingMetrics.processingTime, 0) / 
            images.filter(img => img.processingMetrics?.processingTime).length)
        : null
    };

    const response = {
      success: true,
      images,
      pagination: {
        limit,
        nextKey,
        hasMore: !!nextKey,
        sortBy,
        sortOrder
      },
      summary,
      filters: {
        userId,
        status,
        tags,
        search
      },
      timestamp: new Date().toISOString()
    };

    console.log(`✅ Listed ${images.length} images successfully`);

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify(response)
    };

  } catch (error) {
    console.error("❌ Error listing images:", error);

    return {
      statusCode: 500,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        success: false,
        error: "Failed to list images",
        message: error.message,
        timestamp: new Date().toISOString()
      })
    };
  }
};