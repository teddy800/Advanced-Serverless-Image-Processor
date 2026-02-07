import React from 'react';
import { motion } from 'framer-motion';
import { ImageIcon } from 'lucide-react';

const Gallery = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="page-content"
    >
      <div className="page-header">
        <div className="page-title-section">
          <ImageIcon size={32} className="page-icon" />
          <div>
            <h1 className="page-title">Image Gallery</h1>
            <p className="page-subtitle">Browse and manage your processed images</p>
          </div>
        </div>
      </div>

      <div className="content-section">
        <div className="empty-state">
          <ImageIcon size={64} className="empty-icon" />
          <h3>Gallery Coming Soon</h3>
          <p>This feature is under development</p>
        </div>
      </div>
    </motion.div>
  );
};

export default Gallery;
