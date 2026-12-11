/**
 * Protects every API route except sign-in: the request must carry a valid
 * session cookie that belongs to the HR account from .env.
 */
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const wrap = require('../utils/wrap');
const { jwtSecret, hr } = require('../config/env');
const { SESSION_COOKIE, readCookie } = require('../utils/cookies');

async function auth(req, res, next) {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return res.status(401).json({ message: 'Please sign in' });

  let payload;
  try {
    // Pin the algorithm: a token signed any other way (including "none") is rejected.
    payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
  }

  // The token must still point at the HR account configured in .env.
  const user = await User.findById(payload.sub);
  if (!user || user.email !== hr.email) return res.status(401).json({ message: 'Please sign in' });

  req.user = user;
  next();
}

module.exports = { auth: wrap(auth) };
