// Entry point: load .env, check the settings, connect to MongoDB,
// make sure the HR account exists, then start listening.
require('dotenv').config();
const env = require('./src/config/env'); // exits with a clear message if .env is incomplete
const app = require('./src/app');
const connectDB = require('./src/config/db');
const ensureHrAccount = require('./src/config/seedHr');

connectDB()
  .then(ensureHrAccount)
  .then(() => app.listen(env.port, () => console.log(`API running on http://localhost:${env.port}`)))
  .catch((e) => {
    console.error('Startup failed:', e.message);
    process.exit(1);
  });
