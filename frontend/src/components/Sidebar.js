import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ImageIcon,
  BarChart3,
  Settings,
  Upload,
  Folder,
  Zap,
  Database,
  Cloud,
  Activity,
  Cpu,
  HardDrive,
  Wifi,
  Wand2
} from 'lucide-react';
import { useAppStore } from '../store/appStore';

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { systemStatus, processingStats, analytics } = useAppStore();

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      path: '/dashboard',
      description: 'Overview & Quick Actions'
    },
    {
      id: 'editor',
      label: 'Image Editor',
      icon: Wand2,
      path: '/editor',
      description: 'Advanced Image Processing'
    },
    {
      id: 'gallery',
      label: 'Image Gallery',
      icon: ImageIcon,
      path: '/gallery',
      description: 'Browse & Manage Images'
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: BarChart3,
      path: '/analytics',
      description: 'Performance Insights'
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      path: '/settings',
      description: 'Configuration & Preferences'
    }
  ];

  const quickActions = [
    {
      id: 'upload',
      label: 'Quick Upload',
      icon: Upload,
      action: () => document.getElementById('quick-upload-input')?.click()
    },
    {
      id: 'batch',
      label: 'Batch Process',
      icon: Folder,
      action: () => console.log('Batch process')
    }
  ];

  const systemServices = [
    {
      id: 'localstack',
      label: 'LocalStack',
      icon: Cloud,
      status: systemStatus.localstack,
      description: 'AWS Services Simulation'
    },
    {
      id: 's3',
      label: 'S3 Storage',
      icon: HardDrive,
      status: systemStatus.s3,
      description: 'Object Storage'
    },
    {
      id: 'dynamodb',
      label: 'DynamoDB',
      icon: Database,
      status: systemStatus.dynamodb,
      description: 'NoSQL Database'
    },
    {
      id: 'lambda',
      label: 'Lambda Functions',
      icon: Zap,
      status: systemStatus.lambda,
      description: 'Serverless Computing'
    }
  ];

  const handleNavigation = (path) => {
    navigate(path);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'available':
      case 'running':
      case 'healthy':
        return 'success';
      case 'starting':
      case 'unknown':
        return 'warning';
      case 'error':
      case 'stopped':
        return 'error';
      default:
        return 'neutral';
    }
  };

  return (
    <motion.aside 
      className="sidebar"
      initial={{ x: -280 }}
      animate={{ x: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      {/* Navigation Menu */}
      <div className="sidebar-section">
        <h3 className="sidebar-title">Navigation</h3>
        <nav className="sidebar-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <motion.button
                key={item.id}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleNavigation(item.path)}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="nav-item-icon">
                  <Icon size={20} />
                </div>
                <div className="nav-item-content">
                  <span className="nav-item-label">{item.label}</span>
                  <span className="nav-item-description">{item.description}</span>
                </div>
                {isActive && (
                  <motion.div
                    className="nav-item-indicator"
                    layoutId="activeIndicator"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
              </motion.button>
            );
          })}
        </nav>
      </div>

      {/* Quick Actions */}
      <div className="sidebar-section">
        <h3 className="sidebar-title">Quick Actions</h3>
        <div className="quick-actions">
          {quickActions.map((action) => {
            const Icon = action.icon;
            
            return (
              <motion.button
                key={action.id}
                className="quick-action-btn"
                onClick={action.action}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Icon size={18} />
                <span>{action.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Processing Stats */}
      <div className="sidebar-section">
        <h3 className="sidebar-title">Processing Stats</h3>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon success">
              <Activity size={16} />
            </div>
            <div className="stat-content">
              <span className="stat-value">{processingStats.completed}</span>
              <span className="stat-label">Completed</span>
            </div>
          </div>
          
          <div className="stat-card">
            <div className="stat-icon processing">
              <Cpu size={16} />
            </div>
            <div className="stat-content">
              <span className="stat-value">{processingStats.inProgress}</span>
              <span className="stat-label">Processing</span>
            </div>
          </div>
          
          <div className="stat-card">
            <div className="stat-icon error">
              <Wifi size={16} />
            </div>
            <div className="stat-content">
              <span className="stat-value">{processingStats.failed}</span>
              <span className="stat-label">Failed</span>
            </div>
          </div>
          
          <div className="stat-card">
            <div className="stat-icon neutral">
              <HardDrive size={16} />
            </div>
            <div className="stat-content">
              <span className="stat-value">{analytics.summary?.totalStorage ? (analytics.summary.totalStorage / 1024 / 1024 / 1024).toFixed(1) + 'GB' : '0GB'}</span>
              <span className="stat-label">Storage</span>
            </div>
          </div>
        </div>
      </div>

      {/* System Status */}
      <div className="sidebar-section">
        <h3 className="sidebar-title">System Status</h3>
        <div className="system-status">
          {systemServices.map((service) => {
            const Icon = service.icon;
            const statusColor = getStatusColor(service.status);
            
            return (
              <motion.div
                key={service.id}
                className="service-status"
                whileHover={{ scale: 1.02 }}
              >
                <div className="service-icon">
                  <Icon size={16} />
                </div>
                <div className="service-content">
                  <span className="service-name">{service.label}</span>
                  <span className="service-description">{service.description}</span>
                </div>
                <div className={`service-indicator ${statusColor}`}>
                  <div className="status-dot" />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* System Info */}
      <div className="sidebar-section">
        <div className="system-info">
          <div className="info-item">
            <span className="info-label">Last Updated</span>
            <span className="info-value">
              {systemStatus.lastCheck ? 
                new Date(systemStatus.lastCheck).toLocaleTimeString() : 
                'Never'
              }
            </span>
          </div>
          <div className="info-item">
            <span className="info-label">Version</span>
            <span className="info-value">v2.0.0</span>
          </div>
        </div>
      </div>

      {/* Hidden file input for quick upload */}
      <input
        id="quick-upload-input"
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          // Handle quick upload
          console.log('Quick upload files:', e.target.files);
        }}
      />
    </motion.aside>
  );
};

export default Sidebar;