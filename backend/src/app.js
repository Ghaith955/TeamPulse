const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const { clientUrl, isProduction } = require('./config/env');
const { securityHeaders, checkOrigin } = require('./middleware/security');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

app.disable('x-powered-by'); // don't advertise the framework in every response
// Parse query strings into plain strings only. The default parser turns ?status[$ne]=x
// into an object, which could smuggle MongoDB operators into a query.
app.set('query parser', 'simple');

app.use('/api', securityHeaders(isProduction));
// Only the Angular app may call the API from a browser, and it may send the session cookie.
app.use(cors({ origin: clientUrl, credentials: true }));
app.use(checkOrigin(clientUrl)); // CSRF guard for POST/PUT/PATCH/DELETE
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api', routes);

// When the Angular app has been built (npm run build in frontend/), serve it from here
// so the app and the API share one origin (and the SameSite=Strict cookie works).
const webRoot = path.join(__dirname, '..', '..', 'frontend', 'dist', 'frontend');
if (fs.existsSync(path.join(webRoot, 'index.html'))) {
  app.use(express.static(webRoot));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(webRoot, 'index.html')));
} else {
  app.get('/', (_req, res) => res.json({ name: 'TeamPulse API', status: 'ok' }));
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
