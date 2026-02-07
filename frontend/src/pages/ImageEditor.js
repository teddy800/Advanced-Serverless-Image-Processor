import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Upload,
  Download,
  Wand2,
  Palette,
  Blur,
  Eye,
  EyeOff,
  RotateCw,
  Crop,
  Sparkles,
  Package,
  FileArchive,
  Image as ImageIcon,
  Zap
} from 'lucide-react';
import toast from 'react-hot-toast';
import apiService from '../services/api';

const ImageEditor = () => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [processedImages, setProcessedImages] = useState([]);
  const [selectedOperations, setSelectedOperations] = useState([]);

  const operations = [
    { id: 'grayscale', name: 'Grayscale', icon: Palette, color: '#6b7280' },
    { id: 'sepia', name: 'Sepia', icon: Palette, color: '#92400e' },
    { id: 'blur', name: 'Blur', icon: Blur, color: '#3b82f6' },
    { id: 'blur-faces', name: 'Blur Faces', icon: EyeOff, color: '#ef4444' },
    { id: 'invert', name: 'Invert', icon: RotateCw, color: '#8b5cf6' },
    { id: 'watermark', name: 'Watermark', icon: Eye, color: '#06b6d4' },
    { id: 'sharpen', name: 'Sharpen', icon: Sparkles, color: '#10b981' },
    { id: 'pixelate', name: 'Pixelate', icon: Crop, color: '#f59e0b' },
  ];

  const filters = [
    { id: 'vintage', name: 'Vintage', gradient: 'from-amber-600 to-amber-800' },
    { id: 'dramatic', name: 'Dramatic', gradient: 'from-gray-800 to-black' },
    { id: 'cool', name: 'Cool', gradient: 'from-blue-400 to-blue-600' },
    { id: 'warm', name: 'Warm', gradient: 'from-red-400 to-orange-600' },
    { id: 'noir', name: 'Noir', gradient: 'from-gray-600 to-gray-900' },
    { id: 'fade', name: 'Fade', gradient: 'from-gray-300 to-gray-500' },
    { id: 'glow', name: 'Glow', gradient: 'from-yellow-200 to-yellow-400' },
  ];

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    setSelectedFiles(files);
    toast.success(`${files.length} file(s) selected`);
  };

  const toggleOperation = (opId) => {
    setSelectedOperations(prev => 
      prev.includes(opId) 
        ? prev.filter(id => id !== opId)
        : [...prev, opId]
    );
  };

  const processSingle = async (operation) => {
    if (selectedFiles.length === 0) {
      toast.error('Please select an image first');
      return;
    }

    setProcessing(true);
    try {
      const formData = new FormData();
      formData.append('image', selectedFiles[0]);

      const response = await fetch(`http://localhost:3001/api/process/${operation}`, {
        method: 'POST',
        body: formData
      });

      const result = await response.json();
      
      if (result.success) {
        toast.success(result.message);
        setProcessedImages(prev => [...prev, result]);
      } else {
        toast.error('Processing failed');
      }
    } catch (error) {
      toast.error('Error: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const processBatch = async () => {
    if (selectedFiles.length === 0) {
      toast.error('Please select images first');
      return;
    }

    if (selectedOperations.length === 0) {
      toast.error('Please select at least one operation');
      return;
    }

    setProcessing(true);
    try {
      const formData = new FormData();
      selectedFiles.forEach(file => {
        formData.append('images', file);
      });

      const operations = selectedOperations.map(op => ({ type: op }));
      formData.append('operations', JSON.stringify(operations));

      const response = await fetch('http://localhost:3001/api/process/batch', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();
      
      if (result.success) {
        toast.success(result.message);
        setProcessedImages(result.files);
      } else {
        toast.error('Batch processing failed');
      }
    } catch (error) {
      toast.error('Error: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const processAndZip = async () => {
    if (selectedFiles.length === 0) {
      toast.error('Please select images first');
      return;
    }

    setProcessing(true);
    try {
      const formData = new FormData();
      selectedFiles.forEach(file => {
        formData.append('images', file);
      });

      const operations = selectedOperations.map(op => ({ type: op }));
      formData.append('operations', JSON.stringify(operations));

      const response = await fetch('http://localhost:3001/api/process/zip-all', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();
      
      if (result.success) {
        toast.success(result.message);
        // Trigger download
        window.open(`http://localhost:3001${result.downloadUrl}`, '_blank');
      } else {
        toast.error('ZIP creation failed');
      }
    } catch (error) {
      toast.error('Error: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const applyFilter = async (filterName) => {
    if (selectedFiles.length === 0) {
      toast.error('Please select an image first');
      return;
    }

    setProcessing(true);
    try {
      const formData = new FormData();
      formData.append('image', selectedFiles[0]);

      const response = await fetch(`http://localhost:3001/api/process/filter/${filterName}`, {
        method: 'POST',
        body: formData
      });

      const result = await response.json();
      
      if (result.success) {
        toast.success(result.message);
        setProcessedImages(prev => [...prev, result]);
      } else {
        toast.error('Filter application failed');
      }
    } catch (error) {
      toast.error('Error: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="image-editor">
      <div className="editor-header">
        <h1>🎨 Advanced Image Editor</h1>
        <p>Professional image processing with AI-powered features</p>
      </div>

      {/* File Upload */}
      <motion.div
        className="upload-zone"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileSelect}
          id="file-input"
          style={{ display: 'none' }}
        />
        <label htmlFor="file-input" className="upload-label">
          <Upload size={48} />
          <h3>Select Images</h3>
          <p>{selectedFiles.length > 0 ? `${selectedFiles.length} file(s) selected` : 'Click to select images'}</p>
        </label>
      </motion.div>

      {/* Operations */}
      <div className="operations-section">
        <h2>✨ Image Operations</h2>
        <div className="operations-grid">
          {operations.map((op, index) => {
            const Icon = op.icon;
            const isSelected = selectedOperations.includes(op.id);
            
            return (
              <motion.div
                key={op.id}
                className={`operation-card ${isSelected ? 'selected' : ''}`}
                onClick={() => toggleOperation(op.id)}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                style={{ borderColor: isSelected ? op.color : 'transparent' }}
              >
                <Icon size={32} style={{ color: op.color }} />
                <span>{op.name}</span>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <h2>🎭 Instagram-Style Filters</h2>
        <div className="filters-grid">
          {filters.map((filter, index) => (
            <motion.div
              key={filter.id}
              className={`filter-card bg-gradient-to-br ${filter.gradient}`}
              onClick={() => applyFilter(filter.id)}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <span>{filter.name}</span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="action-buttons">
        <motion.button
          className="btn btn-primary"
          onClick={processBatch}
          disabled={processing || selectedFiles.length === 0}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Package size={20} />
          {processing ? 'Processing...' : 'Batch Process'}
        </motion.button>

        <motion.button
          className="btn btn-success"
          onClick={processAndZip}
          disabled={processing || selectedFiles.length === 0}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <FileArchive size={20} />
          {processing ? 'Creating ZIP...' : 'Process & ZIP All'}
        </motion.button>
      </div>

      {/* Processed Images */}
      {processedImages.length > 0 && (
        <div className="processed-section">
          <h2>✅ Processed Images</h2>
          <div className="processed-grid">
            {processedImages.map((img, index) => (
              <motion.div
                key={index}
                className="processed-card"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
              >
                <ImageIcon size={40} />
                <p>{img.message || 'Processed'}</p>
                <a
                  href={`http://localhost:3001${img.downloadUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="download-btn"
                >
                  <Download size={16} />
                  Download
                </a>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageEditor;
