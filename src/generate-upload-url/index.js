const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { DynamoDBClient, PutItemCommand } = require("@aws-sdk/client-dynamodb");
const { SNSClient, PublishCommand } = require("@aws-sdk/client-sns");
const { v4: uuidv4 } = require("uuid");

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

const s3Client = new S3Client(awsConfig);

const dynamoClient = new DynamoDBClient(awsConfig);

const snsClient = new SNSClient(awsConfig);

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-User-Id",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Content-Type": "application/json"
};

exports.handler = async (event) => {
  console.log("🚀 Generate Upload URL Event:", JSON.stringify(event, null, 2));

  try {
    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
      return {
        statusCode: 200,
        headers: CORS_HEADERS,
        body: JSON.stringify({ message: "CORS preflight successful" })
      };
    }

    // Extract parameters
    const queryParams = event.queryStringParameters || {};
    const headers = event.headers || {};
    
    const filename = queryParams.filename || `image_${Date.now()}.jpg`;
    const userId = headers['x-user-id'] || queryParams.userId || 'anonymous';
    const contentType = queryParams.contentType || 'image/jpeg';
    const fileSize = parseInt(queryParams.fileSize || '0');
    const priority = queryParams.priority || 'normal';
    
    // Validate file size
    const maxFileSize = parseInt(process.env.MAX_FILE_SIZE || '50000000'); // 50MB
    if (fileSize > maxFileSize) {
      return {
        statusCode: 400,
        headers: CORS_HEADERS,
        body: JSON.stringify({ 
          error: "File too large", 
          maxSize: maxFileSize,
          providedSize: fileSize 
        })
      };
    }

    // Validate file type
    const supportedFormats = (process.env.SUPPORTED_FORMATS || 'jpg,jpeg,png,webp').split(',');
    const fileExtension = filename.split('.').pop().toLowerCase();
    if (!supportedFormats.includes(fileExtension)) {
      return {
        statusCode: 400,
        headers: CORS_HEADERS,
        body: JSON.stringify({ 
          error: "Unsupported file format", 
          supported: supportedFormats,
          provided: fileExtension 
        })
      };
    }

    // Generate unique identifiers
    const imageId = uuidv4();
    const timestamp = new Date().toISOString();
    const key = `uploads/${userId}/${timestamp.split('T')[0]}/${imageId}_${filename}`;

    // Create pre-signed URL for upload
    const putCommand = new PutObjectCommand({
      Bucket: process.env.RAW_BUCKET || "advanced-image-processor-raw",
      Key: key,
      ContentType: contentType,
      Metadata: {
        'user-id': userId,
        'image-id': imageId,
        'original-filename': filename,
        'upload-timestamp': timestamp,
        'priority': priority
      }
    });

    const uploadUrl = await getSignedUrl(s3Client, putCommand, { 
      expiresIn: 900 // 15 minutes
    });

    // Store initial metadata in DynamoDB
    const metadataItem = {
      imageId: { S: imageId },
      userId: { S: userId },
      originalFilename: { S: filename },
      s3Key: { S: key },
      contentType: { S: contentType },
      fileSize: { N: fileSize.toString() },
      status: { S: 'pending_upload' },
      priority: { S: priority },
      createdAt: { S: timestamp },
      updatedAt: { S: timestamp },
      uploadUrl: { S: uploadUrl },
      expiresAt: { S: new Date(Date.now() + 900000).toISOString() }, // 15 minutes
      tags: { SS: ['uploaded', 'pending'] },
      processingSteps: { L: [] },
      metadata: { M: {
        originalSize: { N: fileSize.toString() },
        format: { S: fileExtension },
        uploadMethod: { S: 'presigned_url' }
      }}
    };

    await dynamoClient.send(new PutItemCommand({
      TableName: process.env.METADATA_TABLE || "AdvancedImageMetadata",
      Item: metadataItem
    }));

    // Send notification about new upload request
    try {
      await snsClient.send(new PublishCommand({
        TopicArn: `arn:aws:sns:${process.env.AWS_DEFAULT_REGION || 'us-east-1'}:000000000000:image-processing-notifications`,
        Message: JSON.stringify({
          eventType: 'upload_url_generated',
          imageId,
          userId,
          filename,
          timestamp,
          priority
        }),
        Subject: 'New Image Upload URL Generated'
      }));
    } catch (snsError) {
      console.warn("SNS notification failed (local mode):", snsError.message);
    }

    // Generate additional URLs for different upload methods
    const directUploadUrl = uploadUrl;
    const multipartUploadId = uuidv4();

    const response = {
      success: true,
      imageId,
      uploadUrl: directUploadUrl,
      key,
      expiresIn: 900,
      expiresAt: new Date(Date.now() + 900000).toISOString(),
      metadata: {
        userId,
        filename,
        contentType,
        fileSize,
        priority,
        supportedFormats,
        maxFileSize
      },
      uploadMethods: {
        direct: directUploadUrl,
        multipart: {
          uploadId: multipartUploadId,
          endpoint: `${getEndpoint()}/${process.env.RAW_BUCKET || "advanced-image-processor-raw"}/${key}`
        }
      },
      processingOptions: {
        thumbnailSizes: (process.env.THUMBNAIL_SIZES || '150,300,600,1200,1920').split(',').map(Number),
        aiAnalysis: {
          faceDetection: process.env.ENABLE_FACE_DETECTION === 'true',
          objectDetection: process.env.ENABLE_OBJECT_DETECTION === 'true',
          textExtraction: process.env.ENABLE_TEXT_EXTRACTION === 'true',
          contentModeration: process.env.ENABLE_CONTENT_MODERATION === 'true',
          confidenceThreshold: parseInt(process.env.AI_CONFIDENCE_THRESHOLD || '75')
        }
      },
      nextSteps: [
        "Upload your image using the provided URL",
        "Processing will begin automatically upon upload",
        "Check processing status via WebSocket or polling API",
        "Download processed images and thumbnails when ready"
      ]
    };

    console.log("✅ Upload URL generated successfully:", { imageId, key, userId });

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify(response)
    };

  } catch (error) {
    console.error("❌ Error generating upload URL:", error);

    // Send error notification
    try {
      await snsClient.send(new PublishCommand({
        TopicArn: `arn:aws:sns:${process.env.AWS_DEFAULT_REGION || 'us-east-1'}:000000000000:image-processing-errors`,
        Message: JSON.stringify({
          eventType: 'upload_url_generation_failed',
          error: error.message,
          stack: error.stack,
          timestamp: new Date().toISOString()
        }),
        Subject: 'Upload URL Generation Failed'
      }));
    } catch (snsError) {
      console.warn("Error notification failed:", snsError.message);
    }

    return {
      statusCode: 500,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        success: false,
        error: "Failed to generate upload URL",
        message: error.message,
        timestamp: new Date().toISOString(),
        requestId: event.requestContext?.requestId || 'unknown'
      })
    };
  }
};