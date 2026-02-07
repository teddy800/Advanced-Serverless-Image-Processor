const Jimp = require('jimp');
const QRCode = require('qrcode');
const archiver = require('archiver');
const fs = require('fs');
const path = require('path');
const { promisify } = require('util');
const writeFile = promisify(fs.writeFile);
const readFile = promisify(fs.readFile);

/**
 * 🎨 ULTIMATE IMAGE PROCESSING ENGINE
 * All-in-one image manipulation service
 */
class AdvancedImageProcessor {
  
  /**
   * 📦 Batch Process Multiple Images
   */
  async batchProcess(images, operations) {
    console.log(`🚀 Batch processing ${images.length} images with operations:`, operations);
    
    const results = [];
    for (const imagePath of images) {
      try {
        const result = await this.processImage(imagePath, operations);
        results.push({ success: true, path: imagePath, result });
      } catch (error) {
        results.push({ success: false, path: imagePath, error: error.message });
      }
    }
    
    return {
      total: images.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results
    };
  }

  /**
   * 🎨 Process Single Image with Multiple Operations
   */
  async processImage(imagePath, operations) {
    let image = await Jimp.read(imagePath);
    const results = {};

    for (const operation of operations) {
      switch (operation.type) {
        case 'grayscale':
          image = await this.applyGrayscale(image);
          results.grayscale = true;
          break;
        
        case 'sepia':
          image = await this.applySepia(image);
          results.sepia = true;
          break;
        
        case 'blur':
          image = await this.applyBlur(image, operation.level || 5);
          results.blur = operation.level || 5;
          break;
        
        case 'invert':
          image = await this.applyInvert(image);
          results.invert = true;
          break;
        
        case 'watermark':
          image = await this.applyWatermark(image, operation.text, operation.options);
          results.watermark = operation.text;
          break;
        
        case 'resize':
          image = await this.resize(image, operation.width, operation.height);
          results.resize = { width: operation.width, height: operation.height };
          break;
        
        case 'rotate':
          image = await this.rotate(image, operation.degrees);
          results.rotate = operation.degrees;
          break;
        
        case 'flip':
          image = await this.flip(image, operation.horizontal, operation.vertical);
          results.flip = { horizontal: operation.horizontal, vertical: operation.vertical };
          break;
        
        case 'brightness':
          image = await this.adjustBrightness(image, operation.value);
          results.brightness = operation.value;
          break;
        
        case 'contrast':
          image = await this.adjustContrast(image, operation.value);
          results.contrast = operation.value;
          break;
        
        case 'pixelate':
          image = await this.pixelate(image, operation.size || 10);
          results.pixelate = operation.size || 10;
          break;
        
        case 'posterize':
          image = await this.posterize(image, operation.levels || 5);
          results.posterize = operation.levels || 5;
          break;
        
        case 'edge-detect':
          image = await this.edgeDetect(image);
          results.edgeDetect = true;
          break;
        
        case 'emboss':
          image = await this.emboss(image);
          results.emboss = true;
          break;
        
        case 'sharpen':
          image = await this.sharpen(image);
          results.sharpen = true;
          break;
      }
    }

    return { image, operations: results };
  }

  /**
   * 🎨 Grayscale Effect
   */
  async applyGrayscale(image) {
    return image.grayscale();
  }

  /**
   * 🎨 Sepia Effect
   */
  async applySepia(image) {
    return image.sepia();
  }

  /**
   * 🔒 Blur Effect (Privacy/Censorship)
   */
  async applyBlur(image, level = 5) {
    return image.blur(level);
  }

  /**
   * 🔄 Invert Colors
   */
  async applyInvert(image) {
    return image.invert();
  }

  /**
   * © Watermark
   */
  async applyWatermark(image, text, options = {}) {
    const {
      position = 'bottom-right',
      opacity = 0.5,
      fontSize = 32,
      color = 0xFFFFFFFF
    } = options;

    const font = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
    
    let x, y;
    const textWidth = Jimp.measureText(font, text);
    const textHeight = Jimp.measureTextHeight(font, text, textWidth);
    
    switch (position) {
      case 'top-left':
        x = 10;
        y = 10;
        break;
      case 'top-right':
        x = image.bitmap.width - textWidth - 10;
        y = 10;
        break;
      case 'bottom-left':
        x = 10;
        y = image.bitmap.height - textHeight - 10;
        break;
      case 'bottom-right':
      default:
        x = image.bitmap.width - textWidth - 10;
        y = image.bitmap.height - textHeight - 10;
        break;
      case 'center':
        x = (image.bitmap.width - textWidth) / 2;
        y = (image.bitmap.height - textHeight) / 2;
        break;
    }

    return image.print(font, x, y, {
      text,
      alignmentX: Jimp.HORIZONTAL_ALIGN_LEFT,
      alignmentY: Jimp.VERTICAL_ALIGN_TOP
    }, textWidth, textHeight);
  }

  /**
   * 📏 Resize Image
   */
  async resize(image, width, height) {
    return image.resize(width, height);
  }

  /**
   * 🔄 Rotate Image
   */
  async rotate(image, degrees) {
    return image.rotate(degrees);
  }

  /**
   * 🔄 Flip Image
   */
  async flip(image, horizontal = false, vertical = false) {
    if (horizontal) image.flip(true, false);
    if (vertical) image.flip(false, true);
    return image;
  }

  /**
   * ☀️ Adjust Brightness
   */
  async adjustBrightness(image, value) {
    return image.brightness(value);
  }

  /**
   * 🎚️ Adjust Contrast
   */
  async adjustContrast(image, value) {
    return image.contrast(value);
  }

  /**
   * 🎮 Pixelate Effect
   */
  async pixelate(image, size = 10) {
    return image.pixelate(size);
  }

  /**
   * 🎨 Posterize Effect
   */
  async posterize(image, levels = 5) {
    return image.posterize(levels);
  }

  /**
   * 🔍 Edge Detection
   */
  async edgeDetect(image) {
    return image.convolute([
      [-1, -1, -1],
      [-1,  8, -1],
      [-1, -1, -1]
    ]);
  }

  /**
   * 🎭 Emboss Effect
   */
  async emboss(image) {
    return image.convolute([
      [-2, -1, 0],
      [-1,  1, 1],
      [ 0,  1, 2]
    ]);
  }

  /**
   * ✨ Sharpen Effect
   */
  async sharpen(image) {
    return image.convolute([
      [ 0, -1,  0],
      [-1,  5, -1],
      [ 0, -1,  0]
    ]);
  }

  /**
   * 🔒 Blur Faces (Privacy Protection)
   */
  async blurFaces(imagePath, blurLevel = 20) {
    // For now, blur the entire image
    // In production, use face-api.js or AWS Rekognition
    const image = await Jimp.read(imagePath);
    return image.blur(blurLevel);
  }

  /**
   * 📊 Generate QR Code
   */
  async generateQRCode(data, options = {}) {
    const {
      width = 300,
      margin = 4,
      color = { dark: '#000000', light: '#FFFFFF' }
    } = options;

    return await QRCode.toDataURL(data, {
      width,
      margin,
      color
    });
  }

  /**
   * 🎨 Create Collage
   */
  async createCollage(images, layout = 'grid') {
    const loadedImages = await Promise.all(
      images.map(img => Jimp.read(img))
    );

    if (layout === 'grid') {
      const cols = Math.ceil(Math.sqrt(loadedImages.length));
      const rows = Math.ceil(loadedImages.length / cols);
      
      const cellWidth = 300;
      const cellHeight = 300;
      
      const collage = new Jimp(cols * cellWidth, rows * cellHeight, 0xFFFFFFFF);
      
      loadedImages.forEach((img, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        
        img.resize(cellWidth, cellHeight);
        collage.composite(img, col * cellWidth, row * cellHeight);
      });
      
      return collage;
    }
    
    return loadedImages[0];
  }

  /**
   * 📥 Create ZIP Archive
   */
  async createZipArchive(files, outputPath) {
    return new Promise((resolve, reject) => {
      const output = fs.createWriteStream(outputPath);
      const archive = archiver('zip', { zlib: { level: 9 } });

      output.on('close', () => {
        resolve({
          success: true,
          path: outputPath,
          size: archive.pointer(),
          fileCount: files.length
        });
      });

      archive.on('error', (err) => reject(err));

      archive.pipe(output);

      files.forEach(file => {
        if (fs.existsSync(file.path)) {
          archive.file(file.path, { name: file.name || path.basename(file.path) });
        }
      });

      archive.finalize();
    });
  }

  /**
   * 🎨 Apply Instagram-like Filters
   */
  async applyFilter(image, filterName) {
    switch (filterName) {
      case 'vintage':
        return image.sepia().brightness(-0.1).contrast(0.1);
      
      case 'dramatic':
        return image.contrast(0.3).brightness(-0.1);
      
      case 'cool':
        return image.color([{ apply: 'blue', params: [20] }]);
      
      case 'warm':
        return image.color([{ apply: 'red', params: [20] }]);
      
      case 'noir':
        return image.grayscale().contrast(0.2);
      
      case 'fade':
        return image.fade(0.3);
      
      case 'glow':
        return image.brightness(0.2).blur(2);
      
      default:
        return image;
    }
  }

  /**
   * 🎭 Create Thumbnail Strip
   */
  async createThumbnailStrip(imagePath, sizes = [150, 300, 600]) {
    const image = await Jimp.read(imagePath);
    const thumbnails = [];

    for (const size of sizes) {
      const thumb = image.clone().resize(size, Jimp.AUTO);
      thumbnails.push({
        size,
        image: thumb,
        buffer: await thumb.getBufferAsync(Jimp.MIME_JPEG)
      });
    }

    return thumbnails;
  }

  /**
   * 🎨 Add Border
   */
  async addBorder(image, borderWidth = 10, borderColor = 0xFFFFFFFF) {
    const bordered = new Jimp(
      image.bitmap.width + borderWidth * 2,
      image.bitmap.height + borderWidth * 2,
      borderColor
    );
    
    return bordered.composite(image, borderWidth, borderWidth);
  }

  /**
   * 🌈 Adjust Hue/Saturation
   */
  async adjustHueSaturation(image, hue = 0, saturation = 0) {
    return image.color([
      { apply: 'hue', params: [hue] },
      { apply: 'saturate', params: [saturation] }
    ]);
  }

  /**
   * 📸 Create Before/After Comparison
   */
  async createBeforeAfter(originalPath, processedPath) {
    const original = await Jimp.read(originalPath);
    const processed = await Jimp.read(processedPath);
    
    const width = original.bitmap.width;
    const height = original.bitmap.height;
    
    const comparison = new Jimp(width * 2 + 20, height, 0xFFFFFFFF);
    
    comparison.composite(original, 0, 0);
    comparison.composite(processed, width + 20, 0);
    
    return comparison;
  }
}

module.exports = new AdvancedImageProcessor();
