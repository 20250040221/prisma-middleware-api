const HttpError = require('../lib/errors');

function notFoundHandler(req, res, next) {
  return next(new HttpError(404, `Route not found: ${req.method} ${req.path}`));
}

function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err && err.code === 'P2025') {
    return res.status(404).json({ error: 'Resource not found' });
  }
  if (err && err.code === 'P2002') {
    return res.status(409).json({ error: 'Resource already exists' });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }

  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
}

module.exports = { notFoundHandler, errorHandler };
