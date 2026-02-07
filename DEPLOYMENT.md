# 🚀 Production Deployment Guide

## Prerequisites

- AWS Account
- Docker installed
- Node.js 18+ installed
- Domain name (optional)
- SSL certificate (for HTTPS)

## Deployment Options

### Option 1: AWS Elastic Beanstalk

```bash
# Install EB CLI
pip install awsebcli

# Initialize EB application
eb init -p node.js-18 advanced-image-processor

# Create environment
eb create production-env

# Deploy
eb deploy
```

### Option 2: AWS ECS (Elastic Container Service)

```bash
# Build Docker image
docker build -t image-processor:latest .

# Tag for ECR
docker tag image-processor:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/image-processor:latest

# Push to ECR
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/image-processor:latest

# Deploy to ECS
aws ecs update-service --cluster production --service image-processor --force-new-deployment
```

### Option 3: AWS Lambda + API Gateway

```bash
# Package Lambda functions
cd src/generate-upload-url && npm install && zip -r function.zip .

# Deploy using SAM
sam build
sam deploy --guided
```

### Option 4: Traditional VPS (DigitalOcean, Linode, etc.)

```bash
# SSH into server
ssh user@your-server-ip

# Clone repository
git clone <your-repo-url>
cd advanced-image-processor

# Install dependencies
npm install

# Setup PM2 for process management
npm install -g pm2
pm2 start server-enhanced.js --name image-processor

# Setup nginx reverse proxy
sudo nano /etc/nginx/sites-available/image-processor
```

## Environment Configuration

### Production .env
```bash
NODE_ENV=production
PORT=3001
HOST=0.0.0.0

# AWS Production
AWS_ENDPOINT_URL=https://s3.amazonaws.com
AWS_DEFAULT_REGION=us-east-1
AWS_ACCESS_KEY_ID=<your-production-key>
AWS_SECRET_ACCESS_KEY=<your-production-secret>

# S3 Buckets (Production)
RAW_BUCKET=prod-image-processor-raw
PROCESSED_BUCKET=prod-image-processor-processed
ANALYTICS_BUCKET=prod-image-processor-analytics

# DynamoDB Tables (Production)
METADATA_TABLE=ProdImageMetadata
ANALYTICS_TABLE=ProdImageAnalytics

# Security
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
CORS_ORIGIN=https://yourdomain.com
JWT_SECRET=<strong-random-secret>

# Monitoring
LOG_LEVEL=warn
ENABLE_METRICS=true
SENTRY_DSN=<your-sentry-dsn>
```

## Database Setup

### DynamoDB Tables
```bash
# Create production tables
aws dynamodb create-table \
  --table-name ProdImageMetadata \
  --attribute-definitions \
    AttributeName=imageId,AttributeType=S \
  --key-schema \
    AttributeName=imageId,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST
```

### S3 Buckets
```bash
# Create production buckets
aws s3 mb s3://prod-image-processor-raw
aws s3 mb s3://prod-image-processor-processed
aws s3 mb s3://prod-image-processor-analytics

# Enable versioning
aws s3api put-bucket-versioning \
  --bucket prod-image-processor-raw \
  --versioning-configuration Status=Enabled

# Enable encryption
aws s3api put-bucket-encryption \
  --bucket prod-image-processor-raw \
  --server-side-encryption-configuration \
  '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
```

## SSL/HTTPS Setup

### Using Let's Encrypt (Free)
```bash
# Install certbot
sudo apt-get install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
sudo certbot renew --dry-run
```

### Nginx Configuration
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Monitoring Setup

### CloudWatch
```bash
# Install CloudWatch agent
wget https://s3.amazonaws.com/amazoncloudwatch-agent/ubuntu/amd64/latest/amazon-cloudwatch-agent.deb
sudo dpkg -i amazon-cloudwatch-agent.deb

# Configure
sudo /opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-config-wizard
```

### PM2 Monitoring
```bash
# Enable PM2 monitoring
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7

# Monitor
pm2 monit
```

## Backup Strategy

### Automated Backups
```bash
# S3 bucket replication
aws s3api put-bucket-replication \
  --bucket prod-image-processor-raw \
  --replication-configuration file://replication.json

# DynamoDB point-in-time recovery
aws dynamodb update-continuous-backups \
  --table-name ProdImageMetadata \
  --point-in-time-recovery-specification PointInTimeRecoveryEnabled=true
```

## Scaling Configuration

### Auto Scaling (AWS)
```bash
# Create Auto Scaling group
aws autoscaling create-auto-scaling-group \
  --auto-scaling-group-name image-processor-asg \
  --min-size 2 \
  --max-size 10 \
  --desired-capacity 2 \
  --target-group-arns <your-target-group-arn>
```

### Load Balancer
```bash
# Create Application Load Balancer
aws elbv2 create-load-balancer \
  --name image-processor-alb \
  --subnets <subnet-ids> \
  --security-groups <security-group-id>
```

## Health Checks

### Application Health
```bash
# Add to your monitoring
curl https://yourdomain.com/health

# Expected response
{
  "status": "healthy",
  "timestamp": "2026-02-07T...",
  "uptime": 12345,
  "services": {
    "s3": "connected",
    "dynamodb": "connected"
  }
}
```

## Rollback Strategy

### Quick Rollback
```bash
# Using PM2
pm2 reload image-processor --update-env

# Using Docker
docker-compose down
docker-compose up -d --build

# Using AWS
eb deploy --version <previous-version>
```

## Performance Optimization

### CDN Setup (CloudFront)
```bash
# Create CloudFront distribution
aws cloudfront create-distribution \
  --origin-domain-name yourdomain.com \
  --default-root-object index.html
```

### Caching Strategy
```javascript
// Add Redis for caching
const redis = require('redis');
const client = redis.createClient({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT
});
```

## Security Hardening

### Firewall Rules
```bash
# UFW (Ubuntu)
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### Fail2Ban
```bash
# Install
sudo apt-get install fail2ban

# Configure
sudo nano /etc/fail2ban/jail.local
```

## Monitoring Alerts

### CloudWatch Alarms
```bash
# CPU utilization alarm
aws cloudwatch put-metric-alarm \
  --alarm-name high-cpu \
  --alarm-description "Alert when CPU exceeds 80%" \
  --metric-name CPUUtilization \
  --namespace AWS/EC2 \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold
```

## Post-Deployment Checklist

- [ ] Environment variables configured
- [ ] SSL certificate installed
- [ ] Database backups enabled
- [ ] Monitoring configured
- [ ] Alerts set up
- [ ] Load balancer configured
- [ ] Auto-scaling enabled
- [ ] CDN configured
- [ ] Security groups configured
- [ ] Health checks passing
- [ ] Logs aggregation working
- [ ] Performance testing completed
- [ ] Disaster recovery plan documented

## Maintenance

### Regular Tasks
```bash
# Weekly
- Review logs
- Check disk space
- Update dependencies
- Review security alerts

# Monthly
- Security audit
- Performance review
- Cost optimization
- Backup testing

# Quarterly
- Disaster recovery drill
- Architecture review
- Capacity planning
```

## Support

For deployment issues:
- Email: devops@imageprocessor.com
- Slack: #deployment-support
- On-call: +1-XXX-XXX-XXXX
