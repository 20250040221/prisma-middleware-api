const express = require('express');
const maintenanceMode = require('./middlewares/maintenanceMode');
const healthRoutes = require('./routes/health');
const authRoutes = require('./routes/auth');
const bookRoutes = require('./routes/books');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

function createApp(options = {}) {
  const app = express();

  app.use(maintenanceMode({ retryAfter: options.retryAfter ?? 60 }));
  app.use(express.json());

  app.use(healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/books', bookRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
