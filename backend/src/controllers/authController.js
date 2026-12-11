const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { jwtSecret, hr } = require('../config/env');
const { SESSION_COOKIE, SESSION_HOURS, sessionCookieOptions } = require('../utils/cookies');
const { recordFailure, clearFailures } = require('../middleware/rateLimit');

// Compared against when the email is wrong, so a wrong email takes as long as a
// wrong password and response times don't reveal which one was wrong.
const DUMMY_HASH = bcrypt.hashSync('not-the-password', 12);

const publicUser = (u) => ({ id: u._id, email: u.email, name: u.name });

// POST /api/auth/login  { email, password }  -> sets the session cookie
exports.login = async (req, res) => {
  // typeof checks stop {"email": {"$gt": ""}} style operator injection.
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  // Only the HR account from .env may sign in.
  const user = email && email === hr.email ? await User.findOne({ email }).select('+password') : null;
  const passwordOk = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  if (!user || !passwordOk) {
    recordFailure(req.ip);
    return res.status(401).json({ message: 'Wrong email or password' });
  }

  clearFailures(req.ip);
  const token = jwt.sign({ sub: String(user._id) }, jwtSecret, { algorithm: 'HS256', expiresIn: `${SESSION_HOURS}h` });
  res.cookie(SESSION_COOKIE, token, { ...sessionCookieOptions(), maxAge: SESSION_HOURS * 60 * 60 * 1000 });
  res.json({ user: publicUser(user) });
};

// POST /api/auth/logout  -> clears the session cookie
exports.logout = (_req, res) => {
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions());
  res.json({ message: 'Signed out' });
};

// GET /api/auth/me  -> who is signed in (the Angular app calls this on startup)
exports.me = (req, res) => res.json({ user: publicUser(req.user) });
