import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Main application store using Zustand
export const useAppStore = create(
  persist(
    (set, get) => ({
      // UI State
      darkMode: true,
      sidebarOpen: true,
      currentPage: 'dashboard',
      loading: false,
      
      // System Status
      systemStatus: {
        online: false,
        localstack: 'unknown',
        s3: 'unknown',
        dynamodb: 'unknown',
        lambda: 'unknown',
        lastCheck: null,
      },
      
      // Processing State
      processingQueue: [],
      currentProcessing: null,
      processingStats: {
        total: 0,
        completed: 0,
        failed: 0,
        inProgress: 0,
      },
      
      // Image Gallery
      images: [],
      selectedImage: null,
      galleryFilters: {
        status: 'all',
        format: 'all',
        dateRange: 'all',
        search: '',
      },
      
      // Analytics Data
      analytics: {
        summary: {
          totalProcessed: 0,
          successRate: 0,
          averageProcessingTime: 0,
          totalStorage: 0,
        },
        performance: {
          labels: [],
          datasets: [],
        },
        formats: {},
        systemHealth: {},
      },
      
      // User Preferences
      preferences: {
        autoProcess: true,
        notifications: true,
        qualityPreset: 'high',
        thumbnailSizes: [150, 300, 600, 1200],
        outputFormats: ['jpeg', 'webp'],
        compressionLevel: 85,
      },
      
      // WebSocket Connection
      wsConnected: false,
      wsReconnectAttempts: 0,
      
      // Actions
      setDarkMode: (darkMode) => set({ darkMode }),
      
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      
      setCurrentPage: (currentPage) => set({ currentPage }),
      
      setLoading: (loading) => set({ loading }),
      
      updateSystemStatus: (status) => set((state) => ({
        systemStatus: {
          ...state.systemStatus,
          ...status,
          lastCheck: new Date().toISOString(),
        },
      })),
      
      addToProcessingQueue: (item) => set((state) => ({
        processingQueue: [...state.processingQueue, {
          id: Date.now() + Math.random(),
          ...item,
          status: 'queued',
          addedAt: new Date().toISOString(),
        }],
      })),
      
      removeFromProcessingQueue: (id) => set((state) => ({
        processingQueue: state.processingQueue.filter(item => item.id !== id),
      })),
      
      updateProcessingItem: (id, updates) => set((state) => ({
        processingQueue: state.processingQueue.map(item =>
          item.id === id ? { ...item, ...updates } : item
        ),
      })),
      
      setCurrentProcessing: (item) => set({ currentProcessing: item }),
      
      updateProcessingStats: (stats) => set((state) => ({
        processingStats: {
          ...state.processingStats,
          ...stats,
        },
      })),
      
      addImage: (image) => set((state) => ({
        images: [image, ...state.images],
      })),
      
      updateImage: (id, updates) => set((state) => ({
        images: state.images.map(img =>
          img.id === id ? { ...img, ...updates } : img
        ),
      })),
      
      removeImage: (id) => set((state) => ({
        images: state.images.filter(img => img.id !== id),
      })),
      
      setImages: (images) => set({ images }),
      
      setSelectedImage: (image) => set({ selectedImage: image }),
      
      updateGalleryFilters: (filters) => set((state) => ({
        galleryFilters: {
          ...state.galleryFilters,
          ...filters,
        },
      })),
      
      setAnalytics: (analytics) => set({ analytics }),
      
      updateAnalytics: (updates) => set((state) => ({
        analytics: {
          ...state.analytics,
          ...updates,
        },
      })),
      
      updatePreferences: (preferences) => set((state) => ({
        preferences: {
          ...state.preferences,
          ...preferences,
        },
      })),
      
      setWsConnected: (connected) => set({ 
        wsConnected: connected,
        wsReconnectAttempts: connected ? 0 : get().wsReconnectAttempts,
      }),
      
      incrementWsReconnectAttempts: () => set((state) => ({
        wsReconnectAttempts: state.wsReconnectAttempts + 1,
      })),
      
      resetWsReconnectAttempts: () => set({ wsReconnectAttempts: 0 }),
      
      // Computed getters
      getFilteredImages: () => {
        const { images, galleryFilters } = get();
        return images.filter(image => {
          // Status filter
          if (galleryFilters.status !== 'all' && image.status !== galleryFilters.status) {
            return false;
          }
          
          // Format filter
          if (galleryFilters.format !== 'all' && image.format !== galleryFilters.format) {
            return false;
          }
          
          // Search filter
          if (galleryFilters.search && !image.filename.toLowerCase().includes(galleryFilters.search.toLowerCase())) {
            return false;
          }
          
          // Date range filter
          if (galleryFilters.dateRange !== 'all') {
            const imageDate = new Date(image.createdAt);
            const now = new Date();
            const daysDiff = Math.floor((now - imageDate) / (1000 * 60 * 60 * 24));
            
            switch (galleryFilters.dateRange) {
              case 'today':
                if (daysDiff > 0) return false;
                break;
              case 'week':
                if (daysDiff > 7) return false;
                break;
              case 'month':
                if (daysDiff > 30) return false;
                break;
              default:
                break;
            }
          }
          
          return true;
        });
      },
      
      getProcessingProgress: () => {
        const { processingStats } = get();
        const total = processingStats.total;
        if (total === 0) return 0;
        return Math.round((processingStats.completed / total) * 100);
      },
      
      getQueueLength: () => {
        const { processingQueue } = get();
        return processingQueue.filter(item => item.status === 'queued').length;
      },
      
      // Utility actions
      clearProcessingQueue: () => set({ processingQueue: [] }),
      
      clearImages: () => set({ images: [] }),
      
      resetAnalytics: () => set({
        analytics: {
          summary: {
            totalProcessed: 0,
            successRate: 0,
            averageProcessingTime: 0,
            totalStorage: 0,
          },
          performance: {
            labels: [],
            datasets: [],
          },
          formats: {},
          systemHealth: {},
        },
      }),
      
      resetApp: () => set({
        processingQueue: [],
        currentProcessing: null,
        processingStats: {
          total: 0,
          completed: 0,
          failed: 0,
          inProgress: 0,
        },
        images: [],
        selectedImage: null,
        galleryFilters: {
          status: 'all',
          format: 'all',
          dateRange: 'all',
          search: '',
        },
        wsConnected: false,
        wsReconnectAttempts: 0,
      }),
    }),
    {
      name: 'advanced-image-processor-store',
      partialize: (state) => ({
        darkMode: state.darkMode,
        sidebarOpen: state.sidebarOpen,
        preferences: state.preferences,
        galleryFilters: state.galleryFilters,
      }),
    }
  )
);