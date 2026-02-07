import React from 'react';
import { motion } from 'framer-motion';
import { 
  Menu, 
  X, 
  Settings, 
  Bell, 
  User, 
  Moon, 
  Sun,
  Activity,
  Zap
} from 'lucide-react';
import { useAppStore } from '../store/appStore';

const Navbar = () => {
  const {
    darkMode,
    sidebarOpen,
    systemStatus,
    processingStats,
    wsConnected,
    setDarkMode,
    setSidebarOpen
  } = useAppStore();

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  return (
    <motion.nav 
      className="navbar"
      initial={{ y: -60 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <div className="navbar-left">
        <motion.button
          className="sidebar-toggle"
          onClick={toggleSidebar}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </motion.button>
        
        <div className="navbar-brand">
          <motion.div
            className="brand-icon"
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          >
            <Zap size={24} />
          </motion.div>
          <div className="brand-text">
            <h1>Advanced Image Processor</h1>
            <span className="brand-subtitle">Serverless • AI-Powered • Real-time</span>
          </div>
        </div>
      </div>

      <div className="navbar-center">
        <div className="system-indicators">
          <motion.div 
            className={`indicator ${systemStatus.online ? 'online' : 'offline'}`}
            animate={{ scale: systemStatus.online ? [1, 1.1, 1] : 1 }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Activity size={16} />
            <span>{systemStatus.online ? 'Online' : 'Offline'}</span>
          </motion.div>
          
          <motion.div 
            className={`indicator ${wsConnected ? 'connected' : 'disconnected'}`}
            animate={{ opacity: wsConnected ? [1, 0.5, 1] : 0.5 }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            <div className="ws-dot" />
            <span>Real-time</span>
          </motion.div>
          
          {processingStats.inProgress > 0 && (
            <motion.div 
              className="indicator processing"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <div className="processing-spinner" />
              <span>{processingStats.inProgress} Processing</span>
            </motion.div>
          )}
        </div>
      </div>

      <div className="navbar-right">
        <div className="navbar-stats">
          <div className="stat">
            <span className="stat-value">{processingStats.completed}</span>
            <span className="stat-label">Processed</span>
          </div>
          <div className="stat">
            <span className="stat-value">{Math.round((processingStats.completed / (processingStats.total || 1)) * 100)}%</span>
            <span className="stat-label">Success</span>
          </div>
        </div>

        <div className="navbar-actions">
          <motion.button
            className="navbar-btn"
            onClick={toggleDarkMode}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            title={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </motion.button>

          <motion.button
            className="navbar-btn"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            title="Notifications"
          >
            <Bell size={18} />
            <span className="notification-badge">3</span>
          </motion.button>

          <motion.button
            className="navbar-btn"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            title="Settings"
          >
            <Settings size={18} />
          </motion.button>

          <motion.div
            className="user-avatar"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <User size={18} />
          </motion.div>
        </div>
      </div>
    </motion.nav>
  );
};

export default Navbar;