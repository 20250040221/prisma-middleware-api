function maintenanceMode({ retryAfter = 60 } = {}) {
  return function maintenanceMiddleware(req, res, next) {
    if (process.env.MAINTENANCE !== 'true') {
      return next();
    }

    if (
      req.method === 'GET' &&
      req.originalUrl &&
      req.originalUrl.split('?')[0] === '/health'
    ) {
      return next();
    }

    res.set('Retry-After', String(retryAfter));
    return res.status(503).json({
      error: 'Service temporarily unavailable for maintenance',
    });
  };
}

module.exports = maintenanceMode;
