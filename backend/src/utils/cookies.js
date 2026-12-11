/**
 * Session cookie helpers. The JWT lives in an httpOnly cookie instead of
 * localStorage, so JavaScript running in the page (including injected scripts)
 * can never read it.
 */
const { isProduction } = require('../config/env');

const SESSION_COOKIE = 'tp_session';
const SESSION_HOURS = 8;

// The same options must be used to set and to clear the cookie, or clearing silently fails.
function sessionCookieOptions() {
  return {
    httpOnly: true, // not readable from JavaScript
    sameSite: 'strict', // never sent on requests started by another site (CSRF protection)
    secure: isProduction, // HTTPS-only in production; local development runs on plain HTTP
    path: '/api', // only sent to the API, nowhere else
  };
}

// Reads one cookie from the raw Cookie header (avoids pulling in cookie-parser for one value).
function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq !== -1 && part.slice(0, eq).trim() === name) {
      try {
        return decodeURIComponent(part.slice(eq + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

module.exports = { SESSION_COOKIE, SESSION_HOURS, sessionCookieOptions, readCookie };
