import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

// Import components
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import ImageEditor from './pages/ImageEditor';
import Gallery from './pages/Gallery';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import LoadingScreen from './components/LoadingScreen';
import ErrorBoundary from './components/ErrorBoundary';

// Import services
import apiService from './services/api';
import wsService from './services/websocket';
import { useAppStore } from './store/appStore';

// Import styles
import './App.css';

function App() {
  const {
    darkMode,
    sidebarOpen,
    currentPage,
    loading,
    systemStatus,
    setLoading,
    updateSystemStatus,
    setCurrentPage
  } = useAppStore();

  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      setLoading(true);
      
      // Check system health
      await checkSystemHealth();
      
      // Initialize WebSocket connection
      wsService.connect();
      
      // Load initial data
      await loadInitialData();
      
    } catch (error) {
      console.error('❌ App initialization failed:', error);
    } finally {
      setLoading(false);
      setInitializing(false);
    }
  };

  const checkSystemHealth = async () => {
    try {
      const [healthResponse, localstackHealth] = await Promise.allSettled([
        apiService.getHealth(),
        apiService.getLocalStackHealth()
      ]);

      const health = healthResponse.status === 'fulfilled' ? healthResponse.value : null;
      const localstack = localstackHealth.status === 'fulfilled' ? localstackHealth.value : null;

      updateSystemStatus({
        online: !!health,
        localstack: localstack?.status || 'unknown',
        s3: localstack?.services?.s3 || 'unknown',
        dynamodb: localstack?.services?.dynamodb || 'unknown',
        lambda: localstack?.services?.lambda || 'unknown',
        lastCheck: new Date().toISOString()
      });

    } catch (error) {
      console.error('❌ Health check failed:', error);
      updateSystemStatus({
        online: false,
        localstack: 'error',
        s3: 'error',
        dynamodb: 'error',
        lambda: 'error',
        lastCheck: new Date().toISOString()
      });
    }
  };

  const loadInitialData = async () => {
    try {
      // Load recent images
      const imagesResponse = await apiService.getImages({ limit: 10 });
      // Store will be updated via the API service
      
      // Load analytics
      const analyticsResponse = await apiService.getAnalytics();
      // Store will be updated via the API service
      
    } catch (error) {
      console.error('❌ Failed to load initial data:', error);
    }
  };

  if (initializing) {
    return <LoadingScreen message="Initializing Advanced Image Processor..." />;
  }

  return (
    <ErrorBoundary>
      <Router>
        <div className={`app ${darkMode ? 'dark' : 'light'}`}>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: darkMode ? '#1f2937' : '#ffffff',
                color: darkMode ? '#f9fafb' : '#111827',
                border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
              },
            }}
          />
          
          <Navbar />
          
          <div className="app-body">
            <AnimatePresence>
              {sidebarOpen && (
                <motion.div
                  initial={{ x: -280 }}
                  animate={{ x: 0 }}
                  exit={{ x: -280 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                >
                  <Sidebar />
                </motion.div>
              )}
            </AnimatePresence>
            
            <main className={`main-content ${sidebarOpen ? 'with-sidebar' : 'full-width'}`}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentPage}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="page-container"
                >
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/editor" element={<ImageEditor />} />
                    <Route path="/gallery" element={<Gallery />} />
                    <Route path="/analytics" element={<Analytics />} />
                    <Route path="/settings" element={<Settings />} />
                  </Routes>
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
          
          {/* System Status Indicator */}
          <div className="system-status-indicator">
            <div className={`status-dot ${systemStatus.online ? 'online' : 'offline'}`} />
            <span className="status-text">
              {systemStatus.online ? 'System Online' : 'System Offline'}
            </span>
          </div>
          
          {/* Loading Overlay */}
          <AnimatePresence>
            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="loading-overlay"
              >
                <LoadingScreen message="Processing..." />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Router>
    </ErrorBoundary>
  );
}

export default App;