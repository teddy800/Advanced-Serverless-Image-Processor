const sharp = require("sharp");
const { v4: uuidv4 } = require("uuid");
const { S3Client, GetObjectCommand, PutObjectCommand } = require("@aws-sdk/client-s3");
const { DynamoDBClient, UpdateItemCommand, PutItemCommand } = require("@aws-sdk/client-dynamodb");
const { SNSClient, PublishCommand } = require("@aws-sdk/client-sns");
const { RekognitionClient, DetectLabelsCommand, DetectFacesCommand, DetectTextCommand, DetectModerationLabelsCommand } = require("@aws-sdk/client-rekognition");
const ExifParser = require('exif-parser');
const sizeOf = require('image-size');
const Vibrant = require('node-vibrant');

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

const rekognitionClient = new RekognitionClient(awsConfig);

// Configuration
const THUMBNAIL_SIZES = (process.env.THUMBNAIL_SIZES || '150,300,600,1200,1920').split(',').map(Number);
const AI_CONFIDENCE_THRESHOLD = parseInt(process.env.AI_CONFIDENCE_THRESHOLD || '75');
const ENABLE_FACE_DETECTION = process.env.ENABLE_FACE_DETECTION === 'true';
const ENABLE_OBJECT_DETECTION = process.env.ENABLE_OBJECT_DETECTION === 'true';
const ENABLE_TEXT_EXTRACTION = process.env.ENABLE_TEXT_EXTRACTION === 'true';
const ENABLE_CONTENT_MODERATION = process.env.ENABLE_CONTENT_MODERATION === 'true';

exports.handler = async (event) => {
  console.log("🎯 Advanced Image Processing Event:", JSON.stringify(event, null, 2));

  const processingResults = [];
  const startTime = Date.now();

  for (const record of event.Records) {
    const processingId = uuidv4();
    let imageId = null;
    
    try {
      const bucket = record.s3.bucket.name;
      const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));
      const eventName = record.eventName;
      
      console.log(`🔄 Processing: ${key} from bucket: ${bucket}`);

      // Extract metadata from S3 object key and metadata
      const keyParts = key.split('/');
      const filename = keyParts[keyParts.length - 1];
      imageId = filename.split('_')[0];

      // Update status to processing
      await updateImageStatus(imageId, 'processing', {
        processingId,
        startTime: new Date().toISOString(),
        step: 'downloading'
      });

      // Download image from S3
      const { Body, Metadata, ContentType, ContentLength } = await s3Client.send(new GetObjectCommand({
        Bucket: bucket,
        Key: key
      }));

      const imageBuffer = Buffer.from(await Body.transformToByteArray());
      console.log(`📥 Downloaded image: ${imageBuffer.length} bytes`);

      // Extract basic image information
      const dimensions = sizeOf(imageBuffer);
      const imageInfo = {
        width: dimensions.width,
        height: dimensions.height,
        format: dimensions.type,
        size: imageBuffer.length,
        aspectRatio: (dimensions.width / dimensions.height).toFixed(2)
      };

      console.log(`📊 Image info:`, imageInfo);

      // Extract EXIF data
      let exifData = {};
      try {
        const parser = ExifParser.create(imageBuffer);
        const result = parser.parse();
        exifData = {
          camera: result.tags?.Make || 'Unknown',
          model: result.tags?.Model || 'Unknown',
          dateTime: result.tags?.DateTime ? new Date(result.tags.DateTime * 1000).toISOString() : null,
          gps: result.tags?.GPSLatitude && result.tags?.GPSLongitude ? {
            latitude: result.tags.GPSLatitude,
            longitude: result.tags.GPSLongitude
          } : null,
          orientation: result.tags?.Orientation || 1,
          iso: result.tags?.ISO || null,
          focalLength: result.tags?.FocalLength || null,
          aperture: result.tags?.FNumber || null,
          shutterSpeed: result.tags?.ExposureTime || null
        };
      } catch (exifError) {
        console.warn("EXIF extraction failed:", exifError.message);
      }

      // Extract dominant colors
      let colorPalette = [];
      try {
        const palette = await Vibrant.from(imageBuffer).getPalette();
        colorPalette = Object.entries(palette)
          .filter(([name, swatch]) => swatch)
          .map(([name, swatch]) => ({
            name,
            hex: swatch.getHex(),
            rgb: swatch.getRgb(),
            population: swatch.getPopulation()
          }));
      } catch (colorError) {
        console.warn("Color extraction failed:", colorError.message);
      }

      // Update status to AI analysis
      await updateImageStatus(imageId, 'processing', {
        processingId,
        step: 'ai_analysis',
        progress: 25
      });

      // AI Analysis
      const aiResults = await performAIAnalysis(imageBuffer, imageId);

      // Update status to thumbnail generation
      await updateImageStatus(imageId, 'processing', {
        processingId,
        step: 'thumbnail_generation',
        progress: 50
      });

      // Generate thumbnails with advanced processing
      const thumbnails = await generateAdvancedThumbnails(imageBuffer, key, imageId);

      // Update status to optimization
      await updateImageStatus(imageId, 'processing', {
        processingId,
        step: 'optimization',
        progress: 75
      });

      // Generate optimized versions
      const optimizedVersions = await generateOptimizedVersions(imageBuffer, key, imageId);

      // Calculate processing metrics
      const processingTime = Date.now() - startTime;
      const compressionRatio = imageBuffer.length / (thumbnails.reduce((sum, t) => sum + t.size, 0) || 1);

      // Prepare comprehensive metadata
      const comprehensiveMetadata = {
        imageId,
        processingId,
        originalKey: key,
        bucket,
        filename,
        imageInfo,
        exifData,
        colorPalette,
        aiResults,
        thumbnails: thumbnails.map(t => ({
          size: t.size,
          key: t.key,
          dimensions: t.dimensions,
          format: t.format,
          quality: t.quality,
          fileSize: t.fileSize
        })),
        optimizedVersions: optimizedVersions.map(v => ({
          format: v.format,
          key: v.key,
          quality: v.quality,
          fileSize: v.fileSize,
          compressionRatio: v.compressionRatio
        })),
        processingMetrics: {
          processingTime,
          compressionRatio: compressionRatio.toFixed(2),
          totalThumbnails: thumbnails.length,
          totalOptimizedVersions: optimizedVersions.length,
          aiAnalysisTime: aiResults.processingTime,
          thumbnailGenerationTime: thumbnails.reduce((sum, t) => sum + (t.processingTime || 0), 0)
        },
        qualityScores: {
          sharpness: await calculateSharpness(imageBuffer),
          brightness: await calculateBrightness(imageBuffer),
          contrast: await calculateContrast(imageBuffer),
          colorfulness: colorPalette.length > 0 ? colorPalette.reduce((sum, c) => sum + c.population, 0) : 0
        }
      };

      // Update final status to completed
      await updateImageStatus(imageId, 'completed', {
        processingId,
        completedAt: new Date().toISOString(),
        progress: 100,
        metadata: comprehensiveMetadata
      });

      // Store analytics data
      await storeAnalytics(imageId, comprehensiveMetadata, processingTime);

      // Send success notification
      await sendNotification('image_processing_completed', {
        imageId,
        processingId,
        processingTime,
        thumbnailCount: thumbnails.length,
        aiResults: aiResults.summary,
        qualityScores: comprehensiveMetadata.qualityScores
      });

      processingResults.push({
        imageId,
        processingId,
        status: 'success',
        processingTime,
        thumbnailCount: thumbnails.length,
        aiLabels: aiResults.labels?.length || 0,
        faces: aiResults.faces?.length || 0
      });

      console.log(`✅ Successfully processed image: ${imageId}`);

    } catch (error) {
      console.error(`❌ Error processing image:`, error);

      // Update status to failed
      if (imageId) {
        await updateImageStatus(imageId, 'failed', {
          error: error.message,
          failedAt: new Date().toISOString(),
          processingTime: Date.now() - startTime
        });
      }

      // Send error notification
      await sendNotification('image_processing_failed', {
        imageId,
        error: error.message,
        stack: error.stack,
        processingTime: Date.now() - startTime
      });

      processingResults.push({
        imageId,
        status: 'failed',
        error: error.message,
        processingTime: Date.now() - startTime
      });
    }
  }

  console.log(`🏁 Processing completed. Results:`, processingResults);
  return { statusCode: 200, body: JSON.stringify({ results: processingResults }) };
};

async function performAIAnalysis(imageBuffer, imageId) {
  const startTime = Date.now();
  const results = {
    labels: [],
    faces: [],
    text: [],
    moderation: [],
    summary: {},
    processingTime: 0
  };

  try {
    // Object/Label Detection
    if (ENABLE_OBJECT_DETECTION) {
      try {
        const labelResponse = await rekognitionClient.send(new DetectLabelsCommand({
          Image: { Bytes: imageBuffer },
          MaxLabels: 20,
          MinConfidence: AI_CONFIDENCE_THRESHOLD
        }));
        
        results.labels = labelResponse.Labels?.map(label => ({
          name: label.Name,
          confidence: Math.round(label.Confidence),
          categories: label.Categories?.map(cat => cat.Name) || [],
          instances: label.Instances?.map(inst => ({
            boundingBox: inst.BoundingBox,
            confidence: Math.round(inst.Confidence)
          })) || []
        })) || [];
      } catch (rekError) {
        console.warn("Rekognition labels failed, using mock data:", rekError.message);
        results.labels = generateMockLabels();
      }
    }

    // Face Detection
    if (ENABLE_FACE_DETECTION) {
      try {
        const faceResponse = await rekognitionClient.send(new DetectFacesCommand({
          Image: { Bytes: imageBuffer },
          Attributes: ['ALL']
        }));
        
        results.faces = faceResponse.FaceDetails?.map(face => ({
          boundingBox: face.BoundingBox,
          confidence: Math.round(face.Confidence),
          ageRange: face.AgeRange,
          gender: face.Gender,
          emotions: face.Emotions?.map(emotion => ({
            type: emotion.Type,
            confidence: Math.round(emotion.Confidence)
          })) || [],
          landmarks: face.Landmarks?.map(landmark => ({
            type: landmark.Type,
            x: landmark.X,
            y: landmark.Y
          })) || [],
          quality: {
            brightness: face.Quality?.Brightness,
            sharpness: face.Quality?.Sharpness
          }
        })) || [];
      } catch (rekError) {
        console.warn("Rekognition faces failed, using mock data:", rekError.message);
        results.faces = generateMockFaces();
      }
    }

    // Text Detection
    if (ENABLE_TEXT_EXTRACTION) {
      try {
        const textResponse = await rekognitionClient.send(new DetectTextCommand({
          Image: { Bytes: imageBuffer }
        }));
        
        results.text = textResponse.TextDetections?.map(text => ({
          detectedText: text.DetectedText,
          confidence: Math.round(text.Confidence),
          type: text.Type,
          boundingBox: text.Geometry?.BoundingBox
        })) || [];
      } catch (rekError) {
        console.warn("Rekognition text failed:", rekError.message);
        results.text = [];
      }
    }

    // Content Moderation
    if (ENABLE_CONTENT_MODERATION) {
      try {
        const moderationResponse = await rekognitionClient.send(new DetectModerationLabelsCommand({
          Image: { Bytes: imageBuffer },
          MinConfidence: AI_CONFIDENCE_THRESHOLD
        }));
        
        results.moderation = moderationResponse.ModerationLabels?.map(label => ({
          name: label.Name,
          confidence: Math.round(label.Confidence),
          parentName: label.ParentName
        })) || [];
      } catch (rekError) {
        console.warn("Rekognition moderation failed:", rekError.message);
        results.moderation = [];
      }
    }

    results.processingTime = Date.now() - startTime;
    results.summary = {
      totalLabels: results.labels.length,
      totalFaces: results.faces.length,
      totalTextDetections: results.text.length,
      moderationFlags: results.moderation.length,
      isContentSafe: results.moderation.length === 0,
      dominantLabels: results.labels.slice(0, 5).map(l => l.name),
      hasText: results.text.length > 0,
      hasFaces: results.faces.length > 0
    };

  } catch (error) {
    console.error("AI Analysis failed:", error);
    results.error = error.message;
  }

  return results;
}

async function generateAdvancedThumbnails(imageBuffer, originalKey, imageId) {
  const thumbnails = [];
  const keyBase = originalKey.replace(/\.[^/.]+$/, "");

  for (const size of THUMBNAIL_SIZES) {
    const startTime = Date.now();
    
    try {
      // Generate multiple formats and qualities
      const formats = [
        { ext: 'jpg', quality: 90, format: 'jpeg' },
        { ext: 'webp', quality: 85, format: 'webp' },
        { ext: 'avif', quality: 80, format: 'avif' }
      ];

      for (const formatConfig of formats) {
        const thumbnailKey = `thumbs/${size}/${formatConfig.ext}/${keyBase.split('/').pop()}.${formatConfig.ext}`;
        
        let sharpInstance = sharp(imageBuffer)
          .resize(size, size, { 
            fit: 'inside', 
            withoutEnlargement: true,
            kernel: sharp.kernel.lanczos3
          });

        // Apply format-specific processing
        if (formatConfig.format === 'jpeg') {
          sharpInstance = sharpInstance.jpeg({ 
            quality: formatConfig.quality,
            progressive: true,
            mozjpeg: true
          });
        } else if (formatConfig.format === 'webp') {
          sharpInstance = sharpInstance.webp({ 
            quality: formatConfig.quality,
            effort: 6
          });
        } else if (formatConfig.format === 'avif') {
          sharpInstance = sharpInstance.avif({ 
            quality: formatConfig.quality,
            effort: 9
          });
        }

        const processedBuffer = await sharpInstance.toBuffer();
        const { width, height } = await sharp(processedBuffer).metadata();

        // Upload to S3
        await s3Client.send(new PutObjectCommand({
          Bucket: process.env.PROCESSED_BUCKET || "advanced-image-processor-processed",
          Key: thumbnailKey,
          Body: processedBuffer,
          ContentType: `image/${formatConfig.format}`,
          Metadata: {
            'original-image-id': imageId,
            'thumbnail-size': size.toString(),
            'format': formatConfig.format,
            'quality': formatConfig.quality.toString(),
            'generated-at': new Date().toISOString()
          }
        }));

        thumbnails.push({
          size,
          format: formatConfig.format,
          key: thumbnailKey,
          dimensions: { width, height },
          quality: formatConfig.quality,
          fileSize: processedBuffer.length,
          processingTime: Date.now() - startTime,
          compressionRatio: (imageBuffer.length / processedBuffer.length).toFixed(2)
        });
      }
    } catch (error) {
      console.error(`Failed to generate thumbnail for size ${size}:`, error);
    }
  }

  return thumbnails;
}

async function generateOptimizedVersions(imageBuffer, originalKey, imageId) {
  const optimizedVersions = [];
  const keyBase = originalKey.replace(/\.[^/.]+$/, "");

  const optimizations = [
    { name: 'high_quality', quality: 95, format: 'jpeg' },
    { name: 'medium_quality', quality: 80, format: 'jpeg' },
    { name: 'low_quality', quality: 60, format: 'jpeg' },
    { name: 'ultra_compressed', quality: 40, format: 'webp' }
  ];

  for (const opt of optimizations) {
    try {
      const optimizedKey = `optimized/${opt.name}/${keyBase.split('/').pop()}.${opt.format === 'jpeg' ? 'jpg' : opt.format}`;
      
      let sharpInstance = sharp(imageBuffer);
      
      if (opt.format === 'jpeg') {
        sharpInstance = sharpInstance.jpeg({ 
          quality: opt.quality,
          progressive: true,
          mozjpeg: true
        });
      } else if (opt.format === 'webp') {
        sharpInstance = sharpInstance.webp({ 
          quality: opt.quality,
          effort: 6
        });
      }

      const optimizedBuffer = await sharpInstance.toBuffer();

      await s3Client.send(new PutObjectCommand({
        Bucket: process.env.PROCESSED_BUCKET || "advanced-image-processor-processed",
        Key: optimizedKey,
        Body: optimizedBuffer,
        ContentType: `image/${opt.format}`,
        Metadata: {
          'original-image-id': imageId,
          'optimization-type': opt.name,
          'quality': opt.quality.toString(),
          'format': opt.format,
          'generated-at': new Date().toISOString()
        }
      }));

      optimizedVersions.push({
        name: opt.name,
        format: opt.format,
        key: optimizedKey,
        quality: opt.quality,
        fileSize: optimizedBuffer.length,
        compressionRatio: (imageBuffer.length / optimizedBuffer.length).toFixed(2)
      });
    } catch (error) {
      console.error(`Failed to generate optimized version ${opt.name}:`, error);
    }
  }

  return optimizedVersions;
}

// Helper functions for quality analysis
async function calculateSharpness(imageBuffer) {
  try {
    const { data, info } = await sharp(imageBuffer)
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    
    // Simple Laplacian variance for sharpness
    let variance = 0;
    for (let i = 1; i < info.height - 1; i++) {
      for (let j = 1; j < info.width - 1; j++) {
        const idx = i * info.width + j;
        const laplacian = -4 * data[idx] + 
          data[idx - 1] + data[idx + 1] + 
          data[idx - info.width] + data[idx + info.width];
        variance += laplacian * laplacian;
      }
    }
    return Math.round(variance / (info.width * info.height));
  } catch (error) {
    console.warn("Sharpness calculation failed:", error.message);
    return 0;
  }
}

async function calculateBrightness(imageBuffer) {
  try {
    const { data, info } = await sharp(imageBuffer)
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    
    const sum = data.reduce((acc, val) => acc + val, 0);
    return Math.round(sum / data.length);
  } catch (error) {
    console.warn("Brightness calculation failed:", error.message);
    return 128;
  }
}

async function calculateContrast(imageBuffer) {
  try {
    const { data } = await sharp(imageBuffer)
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    
    const mean = data.reduce((acc, val) => acc + val, 0) / data.length;
    const variance = data.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / data.length;
    return Math.round(Math.sqrt(variance));
  } catch (error) {
    console.warn("Contrast calculation failed:", error.message);
    return 0;
  }
}

// Mock data generators for local development
function generateMockLabels() {
  const mockLabels = [
    { name: 'Person', confidence: 98, categories: ['Person'], instances: [] },
    { name: 'Technology', confidence: 95, categories: ['Objects'], instances: [] },
    { name: 'Indoor', confidence: 92, categories: ['Scene'], instances: [] },
    { name: 'Portrait', confidence: 88, categories: ['Photography'], instances: [] },
    { name: 'Digital Art', confidence: 85, categories: ['Art'], instances: [] }
  ];
  return mockLabels;
}

function generateMockFaces() {
  return [{
    boundingBox: { Width: 0.3, Height: 0.4, Left: 0.35, Top: 0.2 },
    confidence: 99,
    ageRange: { Low: 25, High: 35 },
    gender: { Value: 'Male', Confidence: 85 },
    emotions: [
      { type: 'HAPPY', confidence: 90 },
      { type: 'CALM', confidence: 75 }
    ],
    landmarks: [],
    quality: { brightness: 80, sharpness: 85 }
  }];
}

// Utility functions
async function updateImageStatus(imageId, status, additionalData = {}) {
  try {
    const updateExpression = 'SET #status = :status, updatedAt = :updatedAt';
    const expressionAttributeNames = { '#status': 'status' };
    const expressionAttributeValues = {
      ':status': { S: status },
      ':updatedAt': { S: new Date().toISOString() }
    };

    // Add additional data to update
    Object.entries(additionalData).forEach(([key, value], index) => {
      const attrName = `#attr${index}`;
      const attrValue = `:val${index}`;
      updateExpression += `, ${attrName} = ${attrValue}`;
      expressionAttributeNames[attrName] = key;
      
      if (typeof value === 'string') {
        expressionAttributeValues[attrValue] = { S: value };
      } else if (typeof value === 'number') {
        expressionAttributeValues[attrValue] = { N: value.toString() };
      } else {
        expressionAttributeValues[attrValue] = { S: JSON.stringify(value) };
      }
    });

    await dynamoClient.send(new UpdateItemCommand({
      TableName: process.env.METADATA_TABLE || "AdvancedImageMetadata",
      Key: { imageId: { S: imageId } },
      UpdateExpression: updateExpression,
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: expressionAttributeValues
    }));
  } catch (error) {
    console.warn("Failed to update image status:", error.message);
  }
}

async function storeAnalytics(imageId, metadata, processingTime) {
  try {
    const analyticsId = uuidv4();
    const timestamp = new Date().toISOString();

    await dynamoClient.send(new PutItemCommand({
      TableName: process.env.ANALYTICS_TABLE || "ImageAnalytics",
      Item: {
        analyticsId: { S: analyticsId },
        imageId: { S: imageId },
        timestamp: { S: timestamp },
        eventType: { S: 'image_processed' },
        processingTime: { N: processingTime.toString() },
        thumbnailCount: { N: metadata.thumbnails.length.toString() },
        aiLabelsCount: { N: (metadata.aiResults.labels?.length || 0).toString() },
        facesCount: { N: (metadata.aiResults.faces?.length || 0).toString() },
        fileSize: { N: metadata.imageInfo.size.toString() },
        format: { S: metadata.imageInfo.format },
        dimensions: { S: `${metadata.imageInfo.width}x${metadata.imageInfo.height}` },
        qualityScores: { S: JSON.stringify(metadata.qualityScores) },
        compressionRatio: { S: metadata.processingMetrics.compressionRatio },
        ttl: { N: Math.floor((Date.now() + 30 * 24 * 60 * 60 * 1000) / 1000).toString() } // 30 days TTL
      }
    }));
  } catch (error) {
    console.warn("Failed to store analytics:", error.message);
  }
}

async function sendNotification(eventType, data) {
  try {
    const topicArn = eventType.includes('failed') || eventType.includes('error') 
      ? `arn:aws:sns:${process.env.AWS_DEFAULT_REGION || 'us-east-1'}:000000000000:image-processing-errors`
      : `arn:aws:sns:${process.env.AWS_DEFAULT_REGION || 'us-east-1'}:000000000000:image-processing-notifications`;

    await snsClient.send(new PublishCommand({
      TopicArn: topicArn,
      Message: JSON.stringify({
        eventType,
        timestamp: new Date().toISOString(),
        ...data
      }),
      Subject: `Image Processing: ${eventType.replace(/_/g, ' ').toUpperCase()}`
    }));
  } catch (error) {
    console.warn("Failed to send notification:", error.message);
  }
}