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

app.use(securityHeaders(isProduction));
// Only the Angular app may call the API from a browser, and it may send the session cookie.
app.use(cors({ origin: clientUrl, credentials: true }));
app.use(checkOrigin(clientUrl)); // CSRF guard for POST/PUT/PATCH/DELETE
app.use(express.json({ limit: '100kb' }));

app.get('/', (_req, res) => res.json({ name: 'TeamPulse API', status: 'ok' }));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
