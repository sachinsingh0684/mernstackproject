export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join('. ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid ID format.';
  } else if (err.code === 11000) {
    status = 409;
    message = 'Duplicate record already exists.';
  }
  if (status >= 500) console.error('[PulseMap API Error]', err);
  res.status(status).json({ message });
}
