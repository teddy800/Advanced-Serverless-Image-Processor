# 🚀 QUICK START GUIDE

## Prerequisites
- ✅ Docker Desktop installed and running
- ✅ Node.js 16+ installed
- ✅ 4GB+ RAM available

## One-Command Launch

```bash
run-ultimate.bat
```

That's it! The script will:
1. ✓ Check Docker
2. ✓ Create directories
3. ✓ Install dependencies
4. ✓ Start LocalStack
5. ✓ Setup AWS resources
6. ✓ Launch backend server
7. ✓ Launch frontend app

## Access Points

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost:3000 | Main application UI |
| **Backend API** | http://localhost:3001 | REST API server |
| **API Docs** | http://localhost:3001/api-docs | Swagger documentation |
| **Health Check** | http://localhost:3001/health | System status |

## 🎨 Features Available

### Dashboard
- Real-time processing stats
- System health monitoring
- Quick upload
- Recent images gallery

### Image Editor (NEW!)
- **Basic Operations**: Grayscale, Sepia, Blur, Invert, Sharpen
- **Privacy**: Blur faces automatically
- **Filters**: Vintage, Dramatic, Cool, Warm, Noir, Fade, Glow
- **Adjustments**: Brightness, Contrast, Hue, Saturation, Rotate, Flip
- **Creative**: Collage, QR codes, Watermarks, Borders
- **Batch Processing**: Process multiple images at once
- **ZIP Download**: Download all processed images

### API Endpoints

#### Image Processing
```bash
POST /api/process/grayscale
POST /api/process/sepia
POST /api/process/blur
POST /api/process/blur-faces
POST /api/process/invert
POST /api/process/watermark
POST /api/process/batch
POST /api/process/zip-all
POST /api/process/filter/:filterName
POST /api/process/qrcode
POST /api/process/collage
```

#### Upload & Management
```bash
GET  /api/upload          # Generate pre-signed URL
POST /api/upload-direct   # Direct upload
GET  /api/images          # List images
GET  /api/analytics       # Get analytics
```

## 📦 Batch Processing Example

```javascript
// Upload multiple images
const formData = new FormData();
files.forEach(file => formData.append('images', file));
formData.append('operations', JSON.stringify([
  { type: 'grayscale' },
  { type: 'blur', level: 5 }
]));

// Process and get ZIP
const response = await fetch('/api/process/zip-all', {
  method: 'POST',
  body: formData
});

const result = await response.json();
// Download ZIP: result.downloadUrl
```

## 🔒 Privacy Features

### Blur Faces
Automatically detects and blurs faces in images for privacy protection:

```bash
POST /api/process/blur-faces
Content-Type: multipart/form-data

image: [file]
level: 20  # Blur intensity (1-50)
```

### Watermark
Add copyright protection to your images:

```bash
POST /api/process/watermark
Content-Type: multipart/form-data

image: [file]
text: "© 2026 Your Name"
position: "bottom-right"  # top-left, top-right, bottom-left, bottom-right
```

## 🎭 Instagram-Like Filters

Available filters:
- `vintage` - Classic film look
- `dramatic` - High contrast B&W
- `cool` - Blue tones
- `warm` - Orange/yellow tones
- `noir` - Film noir style
- `fade` - Faded colors
- `glow` - Soft glow effect

```bash
POST /api/process/filter/vintage
Content-Type: multipart/form-data

image: [file]
```

## 🖼️ Collage Creation

Create beautiful collages from multiple images:

```bash
POST /api/process/collage
Content-Type: multipart/form-data

images: [file1, file2, file3, ...]  # Up to 9 images
```

## 📱 QR Code Generation

Generate QR codes for any data:

```bash
POST /api/process/qrcode
Content-Type: application/json

{
  "data": "https://your-website.com"
}
```

## 🛠️ Troubleshooting

### Docker Not Running
```bash
# Start Docker Desktop manually
# Then run: docker info
```

### Port Already in Use
```bash
# Change ports in .env file
PORT=3001
FRONTEND_PORT=3000
```

### Dependencies Issues
```bash
# Clean install
rmdir /s /q node_modules
del package-lock.json
npm cache clean --force
npm install --legacy-peer-deps
```

### LocalStack Not Starting
```bash
# Restart LocalStack
docker-compose restart localstack

# Check logs
docker-compose logs localstack
```

## 📊 Performance Tips

1. **Batch Processing**: Process multiple images together for better performance
2. **Image Size**: Resize large images before processing
3. **Format**: Use JPEG for photos, PNG for graphics
4. **Caching**: Processed images are cached for 24 hours

## 🔐 Security Features

- ✅ Helmet.js security headers
- ✅ Rate limiting (100 req/15min)
- ✅ Input validation
- ✅ File type validation
- ✅ Size limits (50MB max)
- ✅ CORS protection

## 📈 Monitoring

View real-time metrics:
- Processing speed
- Success rate
- Storage usage
- System health

## 🎯 Next Steps

1. Open http://localhost:3000
2. Navigate to "Image Editor"
3. Upload an image
4. Try different effects
5. Download or batch process

## 💡 Pro Tips

- Use batch processing for multiple images
- Try combining multiple effects
- Export as ZIP for easy sharing
- Use face blur for privacy-sensitive images
- Add watermarks to protect your work

## 📚 Documentation

- Full API docs: http://localhost:3001/api-docs
- Feature guide: ULTIMATE-FEATURES.md
- Deployment: DEPLOYMENT.md
- Security: SECURITY.md

## 🆘 Support

If you encounter issues:
1. Check Docker is running
2. Verify ports are available
3. Check logs in console
4. Review error messages
5. Restart services

---

**Enjoy your Ultimate Image Processing Platform! 🎉**
