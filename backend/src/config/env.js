/**
 * Reads the settings from .env (loaded by dotenv in server.js) and checks them
 * once, at startup. A missing or weak value stops the server with a clear
 * message instead of causing confusing errors later.
 */
const problems = [];

function read(name, { fallback, minLength } = {}) {
  const value = (process.env[name] || '').trim() || fallback;
  if (!value) problems.push(`${name} is missing`);
  else if (minLength && value.length < minLength) problems.push(`${name} must be at least ${minLength} characters`);
  return value;
}

const env = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: read('MONGO_URI', { fallback: 'mongodb://127.0.0.1:27017/employee_mgmt' }),
  clientUrl: read('CLIENT_URL', { fallback: process.env.RENDER_EXTERNAL_URL || 'http://localhost:4200' }),
  // Signs the session tokens. 64 random hex characters = 256 bits.
  jwtSecret: read('JWT_SECRET', { minLength: 32 }),
  isProduction: process.env.NODE_ENV === 'production',
  // The single account that can sign in (see config/seedHr.js).
  hr: {
    email: (read('HR_EMAIL') || '').toLowerCase(),
    password: read('HR_PASSWORD', { minLength: 12 }),
    name: read('HR_NAME', { fallback: 'HR Manager' }),
  },
};

if (problems.length) {
  console.error('Fix these settings in backend/.env (see .env.example):\n  - ' + problems.join('\n  - '));
  process.exit(1);
}

module.exports = env;
