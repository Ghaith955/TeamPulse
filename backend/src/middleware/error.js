// Unknown routes.
exports.notFound = (_req, res) => res.status(404).json({ message: 'Route not found' });

// One place that turns errors into safe JSON answers. Details are logged on the
// server, never sent to the browser.
exports.errorHandler = (err, _req, res, _next) => {
  if (err.status && err.status < 500) return res.status(err.status).json({ message: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request is too large' });
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join('. ') });
  }
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid value for ' + err.path });
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    return res.status(400).json({ message: field ? `That ${field} is already in use` : 'Duplicate value' });
  }
  console.error(err);
  res.status(500).json({ message: 'Server error' });
};
