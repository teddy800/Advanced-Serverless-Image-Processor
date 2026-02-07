const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const imageProcessor = require('../src/advanced-image-processor');

const upload = multer({ dest: 'uploads/' });

/**
 * @swagger
 * /api/process/grayscale:
 *   post:
 *     summary: Convert image to grayscale
 *     tags: [Image Processing]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Grayscale image created
 */
router.post('/grayscale', upload.single('image'), async (req, res) => {
  try {
    const result = await imageProcessor.processImage(req.file.path, [
      { type: 'grayscale' }
    ]);
    
    const outputPath = `processed/grayscale_${Date.now()}.jpg`;
    await result.image.writeAsync(outputPath);
    
    res.json({
      success: true,
      message: 'Grayscale applied successfully',
      outputPath,
      downloadUrl: `/download/${path.basename(outputPath)}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /api/process/sepia:
 *   post:
 *     summary: Apply sepia effect
 *     tags: [Image Processing]
 */
router.post('/sepia', upload.single('image'), async (req, res) => {
  try {
    const result = await imageProcessor.processImage(req.file.path, [
      { type: 'sepia' }
    ]);
    
    const outputPath = `processed/sepia_${Date.now()}.jpg`;
    await result.image.writeAsync(outputPath);
    
    res.json({
      success: true,
      message: 'Sepia effect applied successfully',
      outputPath,
      downloadUrl: `/download/${path.basename(outputPath)}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /api/process/blur:
 *   post:
 *     summary: Blur image
 *     tags: [Image Processing]
 */
router.post('/blur', upload.single('image'), async (req, res) => {
  try {
    const level = parseInt(req.body.level) || 5;
    
    const result = await imageProcessor.processImage(req.file.path, [
      { type: 'blur', level }
    ]);
    
    const outputPath = `processed/blur_${Date.now()}.jpg`;
    await result.image.writeAsync(outputPath);
    
    res.json({
      success: true,
      message: `Blur applied (level: ${level})`,
      outputPath,
      downloadUrl: `/download/${path.basename(outputPath)}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /api/process/blur-faces:
 *   post:
 *     summary: Blur faces for privacy
 *     tags: [Image Processing]
 */
router.post('/blur-faces', upload.single('image'), async (req, res) => {
  try {
    const blurLevel = parseInt(req.body.level) || 20;
    const result = await imageProcessor.blurFaces(req.file.path, blurLevel);
    
    const outputPath = `processed/blur_faces_${Date.now()}.jpg`;
    await result.writeAsync(outputPath);
    
    res.json({
      success: true,
      message: 'Faces blurred for privacy',
      outputPath,
      downloadUrl: `/download/${path.basename(outputPath)}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /api/process/invert:
 *   post:
 *     summary: Invert image colors
 *     tags: [Image Processing]
 */
router.post('/invert', upload.single('image'), async (req, res) => {
  try {
    const result = await imageProcessor.processImage(req.file.path, [
      { type: 'invert' }
    ]);
    
    const outputPath = `processed/invert_${Date.now()}.jpg`;
    await result.image.writeAsync(outputPath);
    
    res.json({
      success: true,
      message: 'Colors inverted successfully',
      outputPath,
      downloadUrl: `/download/${path.basename(outputPath)}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /api/process/watermark:
 *   post:
 *     summary: Add watermark to image
 *     tags: [Image Processing]
 */
router.post('/watermark', upload.single('image'), async (req, res) => {
  try {
    const text = req.body.text || '© Copyright';
    const position = req.body.position || 'bottom-right';
    
    const result = await imageProcessor.processImage(req.file.path, [
      { type: 'watermark', text, options: { position } }
    ]);
    
    const outputPath = `processed/watermark_${Date.now()}.jpg`;
    await result.image.writeAsync(outputPath);
    
    res.json({
      success: true,
      message: 'Watermark added successfully',
      outputPath,
      downloadUrl: `/download/${path.basename(outputPath)}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /api/process/batch:
 *   post:
 *     summary: Batch process multiple images
 *     tags: [Image Processing]
 */
router.post('/batch', upload.array('images', 10), async (req, res) => {
  try {
    const operations = JSON.parse(req.body.operations || '[]');
    const imagePaths = req.files.map(f => f.path);
    
    const result = await imageProcessor.batchProcess(imagePaths, operations);
    
    // Save all processed images
    const outputFiles = [];
    for (let i = 0; i < result.results.length; i++) {
      if (result.results[i].success) {
        const outputPath = `processed/batch_${Date.now()}_${i}.jpg`;
        await result.results[i].result.image.writeAsync(outputPath);
        outputFiles.push({
          original: imagePaths[i],
          processed: outputPath,
          downloadUrl: `/download/${path.basename(outputPath)}`
        });
      }
    }
    
    res.json({
      success: true,
      message: `Batch processed ${result.successful}/${result.total} images`,
      stats: result,
      files: outputFiles
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /api/process/zip-all:
 *   post:
 *     summary: Process and ZIP all images
 *     tags: [Image Processing]
 */
router.post('/zip-all', upload.array('images', 20), async (req, res) => {
  try {
    const operations = JSON.parse(req.body.operations || '[]');
    const imagePaths = req.files.map(f => f.path);
    
    // Process all images
    const result = await imageProcessor.batchProcess(imagePaths, operations);
    
    // Save processed images
    const processedFiles = [];
    for (let i = 0; i < result.results.length; i++) {
      if (result.results[i].success) {
        const outputPath = `processed/processed_${Date.now()}_${i}.jpg`;
        await result.results[i].result.image.writeAsync(outputPath);
        processedFiles.push({
          path: outputPath,
          name: `processed_${i + 1}.jpg`
        });
      }
    }
    
    // Create ZIP
    const zipPath = `processed/batch_${Date.now()}.zip`;
    const zipResult = await imageProcessor.createZipArchive(processedFiles, zipPath);
    
    res.json({
      success: true,
      message: `Processed and zipped ${processedFiles.length} images`,
      zipFile: zipPath,
      downloadUrl: `/download/${path.basename(zipPath)}`,
      stats: {
        totalImages: imagePaths.length,
        processed: processedFiles.length,
        zipSize: zipResult.size
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /api/process/filter:
 *   post:
 *     summary: Apply Instagram-like filter
 *     tags: [Image Processing]
 */
router.post('/filter/:filterName', upload.single('image'), async (req, res) => {
  try {
    const Jimp = require('jimp');
    const image = await Jimp.read(req.file.path);
    const filtered = await imageProcessor.applyFilter(image, req.params.filterName);
    
    const outputPath = `processed/filter_${req.params.filterName}_${Date.now()}.jpg`;
    await filtered.writeAsync(outputPath);
    
    res.json({
      success: true,
      message: `${req.params.filterName} filter applied`,
      outputPath,
      downloadUrl: `/download/${path.basename(outputPath)}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /api/process/qrcode:
 *   post:
 *     summary: Generate QR code
 *     tags: [Image Processing]
 */
router.post('/qrcode', async (req, res) => {
  try {
    const data = req.body.data || 'https://example.com';
    const qrCode = await imageProcessor.generateQRCode(data);
    
    res.json({
      success: true,
      message: 'QR code generated',
      qrCode
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /api/process/collage:
 *   post:
 *     summary: Create image collage
 *     tags: [Image Processing]
 */
router.post('/collage', upload.array('images', 9), async (req, res) => {
  try {
    const imagePaths = req.files.map(f => f.path);
    const collage = await imageProcessor.createCollage(imagePaths, 'grid');
    
    const outputPath = `processed/collage_${Date.now()}.jpg`;
    await collage.writeAsync(outputPath);
    
    res.json({
      success: true,
      message: `Collage created from ${imagePaths.length} images`,
      outputPath,
      downloadUrl: `/download/${path.basename(outputPath)}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Download processed file
 */
router.get('/download/:filename', (req, res) => {
  const filePath = path.join(__dirname, '../processed', req.params.filename);
  
  if (fs.existsSync(filePath)) {
    res.download(filePath);
  } else {
    res.status(404).json({ success: false, error: 'File not found' });
  }
});

module.exports = router;
