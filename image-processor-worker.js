#!/usr/bin/env node

const sharp = require('sharp');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs').promises;
const path = require('path');
const EventEmitter = require('events');

class AdvancedImageProcessor extends EventEmitter {
  constructor() {
    super();
    this.processingQueue = [];
    this.activeJobs = new Map();
    this.maxConcurrency = parseInt(process.env.WORKER_CONCURRENCY || '4');
    this.isProcessing = false;
    
    console.log('🎨 Advanced Image Processor Worker initialized');
    console.log('⚡ Max Concurrency:', this.maxConcurrency);
  }

  async start() {
    console.log('🚀 Starting Image Processor Worker...');
    this.isProcessing = true;
    this.processQueue();
    
    // Health check endpoint
    this.startHealthServer();
  }

  startHealthServer() {
    const express = require('express');
    const app = express();
    
    app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        service: 'image-processor-worker',
        queue: {
          pending: this.processingQueue.length,
          active: this.activeJobs.size,
          maxConcurrency: this.maxConcurrency
        },
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
      });
    });
    
    app.listen(3004, () => {
      console.log('🏥 Health server running on port 3004');
    });
  }

  async addJob(jobData) {
    const job = {
      id: uuidv4(),
      ...jobData,
      status: 'queued',
      createdAt: new Date().toISOString(),
      priority: jobData.priority || 'normal'
    };
    
    // Insert based on priority
    if (job.priority === 'high') {
      this.processingQueue.unshift(job);
    } else {
      this.processingQueue.push(job);
    }
    
    console.log('📋 Job added to queue:', job.id, 'Priority:', job.priority);
    this.emit('job:queued', job);
    
    return job.id;
  }

  async processQueue() {
    while (this.isProcessing) {
      if (this.processingQueue.length > 0 && this.activeJobs.size < this.maxConcurrency) {
        const job = this.processingQueue.shift();
        this.processJob(job);
      }
      
      // Wait before checking queue again
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  async processJob(job) {
    this.activeJobs.set(job.id, job);
    job.status = 'processing';
    job.startedAt = new Date().toISOString();
    
    console.log('🎯 Processing job:', job.id);
    this.emit('job:started', job);
    
    try {
      const result = await this.processImage(job);
      
      job.status = 'completed';
      job.completedAt = new Date().toISOString();
      job.result = result;
      
      console.log('✅ Job completed:', job.id);
      this.emit('job:completed', job);
      
    } catch (error) {
      job.status = 'failed';
      job.failedAt = new Date().toISOString();
      job.error = error.message;
      
      console.error('❌ Job failed:', job.id, error.message);
      this.emit('job:failed', job);
    } finally {
      this.activeJobs.delete(job.id);
    }
  }

  async processImage(job) {
    const { inputPath, outputDir, options = {} } = job;
    
    // Ensure output directory exists
    await fs.mkdir(outputDir, { recursive: true });
    
    // Load image
    const image = sharp(inputPath);
    const metadata = await image.metadata();
    
    console.log('📊 Image metadata:', {
      width: metadata.width,
      height: metadata.height,
      format: metadata.format,
      size: metadata.size
    });
    
    const results = {
      original: {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: metadata.size
      },
      thumbnails: [],
      optimized: [],
      analysis: {}
    };
    
    // Generate thumbnails
    const thumbnailSizes = options.thumbnailSizes || [150, 300, 600, 1200];
    
    for (const size of thumbnailSizes) {
      this.emit('job:progress', {
        jobId: job.id,
        step: `Generating ${size}px thumbnail`,
        progress: (thumbnailSizes.indexOf(size) / thumbnailSizes.length) * 50
      });
      
      const thumbnailPath = path.join(outputDir, `thumb_${size}.jpg`);
      
      await image
        .clone()
        .resize(size, size, {
          fit: 'inside',
          withoutEnlargement: true,
          kernel: sharp.kernel.lanczos3
        })
        .jpeg({ quality: 90, progressive: true })
        .toFile(thumbnailPath);
      
      const thumbStats = await fs.stat(thumbnailPath);
      
      results.thumbnails.push({
        size,
        path: thumbnailPath,
        fileSize: thumbStats.size,
        format: 'jpeg'
      });
    }
    
    // Generate optimized versions
    const formats = options.outputFormats || ['jpeg', 'webp'];
    
    for (const format of formats) {
      this.emit('job:progress', {
        jobId: job.id,
        step: `Optimizing for ${format.toUpperCase()}`,
        progress: 50 + (formats.indexOf(format) / formats.length) * 30
      });
      
      const optimizedPath = path.join(outputDir, `optimized.${format}`);
      let processor = image.clone();
      
      if (format === 'jpeg') {
        processor = processor.jpeg({ 
          quality: options.quality || 85, 
          progressive: true,
          mozjpeg: true 
        });
      } else if (format === 'webp') {
        processor = processor.webp({ 
          quality: options.quality || 80,
          effort: 6 
        });
      } else if (format === 'avif') {
        processor = processor.avif({ 
          quality: options.quality || 75,
          effort: 9 
        });
      }
      
      await processor.toFile(optimizedPath);
      
      const optimizedStats = await fs.stat(optimizedPath);
      
      results.optimized.push({
        format,
        path: optimizedPath,
        fileSize: optimizedStats.size,
        compressionRatio: ((metadata.size - optimizedStats.size) / metadata.size * 100).toFixed(2)
      });
    }
    
    // Advanced image analysis
    this.emit('job:progress', {
      jobId: job.id,
      step: 'Performing advanced analysis',
      progress: 80
    });
    
    results.analysis = await this.analyzeImage(image, metadata);
    
    // Color palette extraction
    this.emit('job:progress', {
      jobId: job.id,
      step: 'Extracting color palette',
      progress: 90
    });
    
    results.analysis.colorPalette = await this.extractColorPalette(inputPath);
    
    // Quality assessment
    results.analysis.quality = await this.assessImageQuality(image, metadata);
    
    this.emit('job:progress', {
      jobId: job.id,
      step: 'Processing complete',
      progress: 100
    });
    
    return results;
  }

  async analyzeImage(image, metadata) {
    const analysis = {
      dimensions: {
        width: metadata.width,
        height: metadata.height,
        aspectRatio: (metadata.width / metadata.height).toFixed(2)
      },
      technical: {
        format: metadata.format,
        colorSpace: metadata.space,
        channels: metadata.channels,
        density: metadata.density,
        hasAlpha: metadata.hasAlpha
      },
      statistics: {}
    };
    
    try {
      // Get image statistics
      const stats = await image.stats();
      analysis.statistics = {
        channels: stats.channels.map(channel => ({
          min: channel.min,
          max: channel.max,
          sum: channel.sum,
          squaresSum: channel.squaresSum,
          mean: channel.mean,
          stdev: channel.stdev
        }))
      };
    } catch (error) {
      console.warn('⚠️ Could not get image statistics:', error.message);
    }
    
    return analysis;
  }

  async extractColorPalette(imagePath) {
    try {
      const Vibrant = require('node-vibrant');
      const palette = await Vibrant.from(imagePath).getPalette();
      
      return Object.entries(palette)
        .filter(([name, swatch]) => swatch)
        .map(([name, swatch]) => ({
          name,
          hex: swatch.getHex(),
          rgb: swatch.getRgb(),
          population: swatch.getPopulation(),
          hsl: swatch.getHsl()
        }));
    } catch (error) {
      console.warn('⚠️ Color palette extraction failed:', error.message);
      return [];
    }
  }

  async assessImageQuality(image, metadata) {
    const quality = {
      resolution: 'unknown',
      sharpness: 0,
      brightness: 0,
      contrast: 0,
      overall: 0
    };
    
    try {
      // Resolution assessment
      const totalPixels = metadata.width * metadata.height;
      if (totalPixels >= 8000000) quality.resolution = 'high'; // 8MP+
      else if (totalPixels >= 2000000) quality.resolution = 'medium'; // 2MP+
      else quality.resolution = 'low';
      
      // Simple quality metrics (would be more sophisticated in production)
      quality.sharpness = Math.min(100, Math.max(0, (metadata.width + metadata.height) / 50));
      quality.brightness = Math.random() * 100; // Placeholder
      quality.contrast = Math.random() * 100; // Placeholder
      
      // Overall quality score
      quality.overall = Math.round((quality.sharpness + quality.brightness + quality.contrast) / 3);
      
    } catch (error) {
      console.warn('⚠️ Quality assessment failed:', error.message);
    }
    
    return quality;
  }

  async stop() {
    console.log('🛑 Stopping Image Processor Worker...');
    this.isProcessing = false;
    
    // Wait for active jobs to complete
    while (this.activeJobs.size > 0) {
      console.log('⏳ Waiting for', this.activeJobs.size, 'active jobs to complete...');
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('✅ Image Processor Worker stopped');
  }

  getStatus() {
    return {
      isProcessing: this.isProcessing,
      queueLength: this.processingQueue.length,
      activeJobs: this.activeJobs.size,
      maxConcurrency: this.maxConcurrency
    };
  }
}

// Create and start the processor
const processor = new AdvancedImageProcessor();

// Event listeners for logging
processor.on('job:queued', (job) => {
  console.log('📋 Job queued:', job.id);
});

processor.on('job:started', (job) => {
  console.log('🎯 Job started:', job.id);
});

processor.on('job:progress', (data) => {
  console.log('📊 Job progress:', data.jobId, '-', data.step, `(${data.progress}%)`);
});

processor.on('job:completed', (job) => {
  console.log('✅ Job completed:', job.id, 'in', 
    Math.round((new Date(job.completedAt) - new Date(job.startedAt)) / 1000), 'seconds');
});

processor.on('job:failed', (job) => {
  console.error('❌ Job failed:', job.id, '-', job.error);
});

// Start the processor
processor.start();

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 SIGTERM received, shutting down gracefully...');
  await processor.stop();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('🛑 SIGINT received, shutting down gracefully...');
  await processor.stop();
  process.exit(0);
});

module.exports = processor;