import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import {
  Upload,
  Zap,
  Activity,
  TrendingUp,
  CheckCircle,
  BarChart3,
  Cpu,
  HardDrive,
  RefreshCw,
  ImageIcon,
  Clock,
  AlertCircle
} from 'lucide-react';
import { useAppStore } from '../store/appStore';
import apiService from '../services/api';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const {
    systemStatus,
    processingStats,
    analytics,
    images,
    updateSystemStatus,
    addToProcessingQueue,
    setImages
  } = useAppStore();

  const [uploading, setUploading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    setRefreshing(true);
    try {
      // Load recent images
      const imagesResponse = await apiService.getImages({ limit: 5 });
      if (imagesResponse.success) {
        setImages(imagesResponse.images || []);
      }

      // Load analytics
      await apiService.getAnalytics();

      // Update system status
      const healthResponse = await apiService.getHealth();
      if (healthResponse) {
        updateSystemStatus({
          online: true,
          localstack: 'healthy',
          s3: 'healthy',
          dynamodb: 'healthy',
          lambda: 'healthy',
          lastCheck: new Date().toISOString()
        });
      }

    } catch (error) {
      console.error('❌ Failed to load dashboard data:', error);
      updateSystemStatus({
        online: false,
        localstack: 'error',
        s3: 'error',
        dynamodb: 'error',
        lambda: 'error',
        lastCheck: new Date().toISOString()
      });
    } finally {
      setRefreshing(false);
    }
  };

  const onDrop = async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;

    setUploading(true);
    
    try {
      for (const file of acceptedFiles) {
        // Validate file
        if (!apiService.isValidImageFormat(file)) {
          toast.error(`Invalid file format: ${file.name}`);
          continue;
        }

        if (!apiService.isValidImageSize(file)) {
          toast.error(`File too large: ${file.name}`);
          continue;
        }

        // Add to processing queue
        addToProcessingQueue({
          filename: file.name,
          size: file.size,
          type: file.type,
          status: 'uploading'
        });

        // Upload file
        const uploadResponse = await apiService.uploadImageDirect(file, {
          onProgress: (progressEvent) => {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            console.log(`Upload progress for ${file.name}: ${progress}%`);
          }
        });

        if (uploadResponse.success) {
          toast.success(`✅ ${file.name} uploaded successfully!`);
        } else {
          toast.error(`❌ Failed to upload ${file.name}`);
        }
      }

      // Refresh data
      await loadDashboardData();

    } catch (error) {
      console.error('❌ Upload error:', error);
      toast.error('Upload failed: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp', '.tiff', '.bmp']
    },
    multiple: true,
    maxSize: 50 * 1024 * 1024 // 50MB
  });

  const quickStats = [
    {
      id: 'processed',
      label: 'Images Processed',
      value: processingStats.completed || 0,
      icon: CheckCircle,
      color: 'success',
      change: '+12%'
    },
    {
      id: 'processing',
      label: 'Currently Processing',
      value: processingStats.inProgress || 0,
      icon: Activity,
      color: 'processing',
      change: null
    },
    {
      id: 'storage',
      label: 'Storage Used',
      value: analytics.summary?.totalStorage ? 
        `${(analytics.summary.totalStorage / 1024 / 1024 / 1024).toFixed(1)}GB` : 
        '0GB',
      icon: HardDrive,
      color: 'neutral',
      change: '+5.2GB'
    },
    {
      id: 'success-rate',
      label: 'Success Rate',
      value: `${Math.round((processingStats.completed / (processingStats.total || 1)) * 100)}%`,
      icon: TrendingUp,
      color: 'success',
      change: '+2.1%'
    }
  ];

  const systemServices = [
    {
      name: 'LocalStack',
      status: systemStatus.localstack || 'unknown',
      icon: Cpu,
      description: 'AWS Services Simulation'
    },
    {
      name: 'S3 Storage',
      status: systemStatus.s3 || 'unknown',
      icon: HardDrive,
      description: 'Object Storage Service'
    },
    {
      name: 'DynamoDB',
      status: systemStatus.dynamodb || 'unknown',
      icon: BarChart3,
      description: 'NoSQL Database'
    },
    {
      name: 'Lambda Functions',
      status: systemStatus.lambda || 'unknown',
      icon: Zap,
      description: 'Serverless Computing'
    }
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy': return '#10b981';
      case 'error': return '#ef4444';
      case 'warning': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div className="header-content">
          <h1>Dashboard</h1>
          <p>Advanced Serverless Image Processing Platform</p>
        </div>
        <motion.button
          className="refresh-btn"
          onClick={loadDashboardData}
          disabled={refreshing}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <RefreshCw size={18} className={refreshing ? 'loading' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </motion.button>
      </div>

      {/* Quick Stats */}
      <div className="stats-grid">
        {quickStats.map((stat, index) => {
          const Icon = stat.icon;
          
          return (
            <motion.div
              key={stat.id}
              className={`stat-card ${stat.color}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <div className="stat-icon">
                <Icon size={24} />
              </div>
              <div className="stat-content">
                <h3>{stat.value}</h3>
                <p>{stat.label}</p>
                {stat.change && (
                  <span className="stat-change">{stat.change}</span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Upload Section */}
      <motion.div
        className="upload-section"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h2>Upload Images</h2>
        <div
          {...getRootProps()}
          className={`dropzone ${isDragActive ? 'active' : ''} ${uploading ? 'uploading' : ''}`}
        >
          <input {...getInputProps()} />
          <div className="dropzone-content">
            <Upload size={48} />
            <h3>
              {isDragActive
                ? 'Drop images here...'
                : uploading
                ? 'Uploading...'
                : 'Drag & drop images or click to select'}
            </h3>
            <p>Supports JPEG, PNG, WebP, TIFF, BMP (max 50MB each)</p>
          </div>
        </div>
      </motion.div>

      {/* System Status */}
      <motion.div
        className="system-status"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <h2>System Status</h2>
        <div className="services-grid">
          {systemServices.map((service, index) => {
            const Icon = service.icon;
            
            return (
              <motion.div
                key={service.name}
                className="service-card"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + index * 0.1 }}
              >
                <div className="service-icon">
                  <Icon size={20} />
                </div>
                <div className="service-content">
                  <h4>{service.name}</h4>
                  <p>{service.description}</p>
                </div>
                <div 
                  className="service-status"
                  style={{ backgroundColor: getStatusColor(service.status) }}
                >
                  {service.status}
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Recent Images */}
      <motion.div
        className="recent-images"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
      >
        <h2>Recent Images</h2>
        {images.length > 0 ? (
          <div className="images-grid">
            {images.slice(0, 6).map((image, index) => (
              <motion.div
                key={image.id || index}
                className="image-card"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8 + index * 0.1 }}
              >
                <div className="image-preview">
                  <ImageIcon size={40} />
                </div>
                <div className="image-info">
                  <h4>{image.filename || `Image ${index + 1}`}</h4>
                  <p>
                    {image.status || 'processed'} • {' '}
                    {image.size ? apiService.formatFileSize(image.size) : 'Unknown size'}
                  </p>
                  <div className="image-meta">
                    <Clock size={14} />
                    <span>{image.createdAt ? new Date(image.createdAt).toLocaleDateString() : 'Recently'}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <ImageIcon size={64} />
            <h3>No images yet</h3>
            <p>Upload your first image to get started</p>
          </div>
        )}
      </motion.div>

      {/* Processing Queue */}
      {processingStats.inProgress > 0 && (
        <motion.div
          className="processing-queue"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
        >
          <h2>Processing Queue</h2>
          <div className="queue-info">
            <Activity size={20} />
            <span>{processingStats.inProgress} images currently processing</span>
          </div>
        </motion.div>
      )}

      {/* System Health Alert */}
      {!systemStatus.online && (
        <motion.div
          className="health-alert"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.0 }}
        >
          <AlertCircle size={20} />
          <span>System services are offline. Please check your LocalStack connection.</span>
        </motion.div>
      )}
    </div>
  );
};

export default Dashboard;