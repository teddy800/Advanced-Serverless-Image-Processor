#!/bin/bash

echo "🚀 Setting up LocalStack resources for Advanced Image Processing Platform..."

# Wait for LocalStack to be ready
sleep 10

# Set AWS CLI to use LocalStack
export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
export AWS_DEFAULT_REGION=us-east-1
export AWS_ENDPOINT_URL=http://localhost:4566

# Create S3 buckets
echo "📦 Creating S3 buckets..."
awslocal s3 mb s3://advanced-image-processor-raw
awslocal s3 mb s3://advanced-image-processor-processed
awslocal s3 mb s3://advanced-image-processor-analytics

# Enable S3 bucket versioning
awslocal s3api put-bucket-versioning --bucket advanced-image-processor-raw --versioning-configuration Status=Enabled
awslocal s3api put-bucket-versioning --bucket advanced-image-processor-processed --versioning-configuration Status=Enabled

# Set CORS for raw bucket
awslocal s3api put-bucket-cors --bucket advanced-image-processor-raw --cors-configuration '{
  "CORSRules": [
    {
      "AllowedHeaders": ["*"],
      "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
      "AllowedOrigins": ["*"],
      "ExposeHeaders": ["ETag"],
      "MaxAgeSeconds": 3000
    }
  ]
}'

# Create DynamoDB tables
echo "🗄️ Creating DynamoDB tables..."

# Main images table
awslocal dynamodb create-table \
    --table-name AdvancedImageMetadata \
    --attribute-definitions \
        AttributeName=imageId,AttributeType=S \
        AttributeName=userId,AttributeType=S \
        AttributeName=createdAt,AttributeType=S \
        AttributeName=status,AttributeType=S \
    --key-schema \
        AttributeName=imageId,KeyType=HASH \
    --provisioned-throughput \
        ReadCapacityUnits=10,WriteCapacityUnits=10 \
    --global-secondary-indexes \
        IndexName=UserIndex,KeySchema=[{AttributeName=userId,KeyType=HASH},{AttributeName=createdAt,KeyType=RANGE}],Projection={ProjectionType=ALL},ProvisionedThroughput={ReadCapacityUnits=5,WriteCapacityUnits=5} \
        IndexName=StatusIndex,KeySchema=[{AttributeName=status,KeyType=HASH},{AttributeName=createdAt,KeyType=RANGE}],Projection={ProjectionType=ALL},ProvisionedThroughput={ReadCapacityUnits=5,WriteCapacityUnits=5}

# Analytics table
awslocal dynamodb create-table \
    --table-name ImageAnalytics \
    --attribute-definitions \
        AttributeName=analyticsId,AttributeType=S \
        AttributeName=imageId,AttributeType=S \
        AttributeName=timestamp,AttributeType=S \
    --key-schema \
        AttributeName=analyticsId,KeyType=HASH \
    --provisioned-throughput \
        ReadCapacityUnits=5,WriteCapacityUnits=5 \
    --global-secondary-indexes \
        IndexName=ImageIndex,KeySchema=[{AttributeName=imageId,KeyType=HASH},{AttributeName=timestamp,KeyType=RANGE}],Projection={ProjectionType=ALL},ProvisionedThroughput={ReadCapacityUnits=5,WriteCapacityUnits=5}

# Processing queue table
awslocal dynamodb create-table \
    --table-name ProcessingQueue \
    --attribute-definitions \
        AttributeName=queueId,AttributeType=S \
        AttributeName=priority,AttributeType=N \
        AttributeName=createdAt,AttributeType=S \
    --key-schema \
        AttributeName=queueId,KeyType=HASH \
    --provisioned-throughput \
        ReadCapacityUnits=5,WriteCapacityUnits=5 \
    --global-secondary-indexes \
        IndexName=PriorityIndex,KeySchema=[{AttributeName=priority,KeyType=HASH},{AttributeName=createdAt,KeyType=RANGE}],Projection={ProjectionType=ALL},ProvisionedThroughput={ReadCapacityUnits=5,WriteCapacityUnits=5}

# Create SNS topics
echo "📢 Creating SNS topics..."
awslocal sns create-topic --name image-processing-notifications
awslocal sns create-topic --name image-processing-errors
awslocal sns create-topic --name real-time-updates

# Create SQS queues
echo "📬 Creating SQS queues..."
awslocal sqs create-queue --queue-name image-processing-queue
awslocal sqs create-queue --queue-name image-processing-dlq
awslocal sqs create-queue --queue-name priority-processing-queue

# Create IAM role for Lambda
echo "🔐 Creating IAM roles..."
awslocal iam create-role --role-name AdvancedImageProcessorRole --assume-role-policy-document '{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "lambda.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}'

# Attach policies
awslocal iam attach-role-policy --role-name AdvancedImageProcessorRole --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
awslocal iam attach-role-policy --role-name AdvancedImageProcessorRole --policy-arn arn:aws:iam::aws:policy/AmazonS3FullAccess
awslocal iam attach-role-policy --role-name AdvancedImageProcessorRole --policy-arn arn:aws:iam::aws:policy/AmazonDynamoDBFullAccess
awslocal iam attach-role-policy --role-name AdvancedImageProcessorRole --policy-arn arn:aws:iam::aws:policy/AmazonRekognitionFullAccess
awslocal iam attach-role-policy --role-name AdvancedImageProcessorRole --policy-arn arn:aws:iam::aws:policy/AmazonSNSFullAccess
awslocal iam attach-role-policy --role-name AdvancedImageProcessorRole --policy-arn arn:aws:iam::aws:policy/AmazonSQSFullAccess

echo "✅ LocalStack setup completed successfully!"
echo "🌐 Access LocalStack at: http://localhost:4566"
echo "📊 S3 buckets created: advanced-image-processor-raw, advanced-image-processor-processed, advanced-image-processor-analytics"
echo "🗄️ DynamoDB tables: AdvancedImageMetadata, ImageAnalytics, ProcessingQueue"