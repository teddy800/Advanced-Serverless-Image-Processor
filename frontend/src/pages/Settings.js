import React from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon } from 'lucide-react';

const Settings = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="page-content"
    >
      <div className="page-header">
        <div className="page-title-section">
          <SettingsIcon size={32} className="page-icon" />
          <div>
            <h1 className="page-title">Settings</h1>
            <p className="page-subtitle">Configure your preferences</p>
          </div>
        </div>
      </div>

      <div className="content-section">
        <div className="empty-state">
          <SettingsIcon size={64} className="empty-icon" />
          <h3>Settings Coming Soon</h3>
          <p>This feature is under development</p>
        </div>
      </div>
    </motion.div>
  );
};

export default Settings;
