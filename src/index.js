const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const ENV = process.env.NODE_ENV || 'development';

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Configuration endpoint - demonstrates configuration as code
app.get('/api/config', (req, res) => {
  const config = {
    environment: ENV,
    version: process.env.APP_VERSION || '1.0.0',
    features: {
      darkMode: process.env.FEATURE_DARK_MODE === 'true',
      analytics: process.env.FEATURE_ANALYTICS === 'true',
      notifications: process.env.FEATURE_NOTIFICATIONS === 'true'
    },
    database: {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      name: process.env.DB_NAME || 'nailaaccountpro'
    },
    api: {
      rateLimit: process.env.API_RATE_LIMIT || 100,
      timeout: process.env.API_TIMEOUT || 30000
    }
  };
  
  res.json({
    success: true,
    message: 'Configuration retrieved successfully',
    data: config,
    timestamp: new Date().toISOString()
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    environment: ENV,
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Demo endpoint showing configuration changes
app.get('/api/demo', (req, res) => {
  res.json({
    message: 'Configuration as Code Demo',
    benefits: [
      'Version controlled configurations',
      'Environment consistency',
      'Automated deployments',
      'Team collaboration',
      'Audit trails'
    ],
    currentConfig: {
      port: PORT,
      environment: ENV,
      nodeVersion: process.version
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Configuration as Code Demo Server running on port ${PORT}`);
  console.log(`🌍 Environment: ${ENV}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`⚙️  Config endpoint: http://localhost:${PORT}/api/config`);
  console.log(`🎯 Demo endpoint: http://localhost:${PORT}/api/demo`);
});

module.exports = app; 