/**
 * Two small security layers applied to every request in app.js.
 */

// Browser security headers on every API response.
function securityHeaders(isProduction) {
  return (_req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff', // don't guess content types
      'X-Frame-Options': 'DENY', // never render inside a frame (clickjacking)
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'", // the API serves JSON only
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cache-Control': 'no-store', // HR data shouldn't sit in browser or proxy caches
    });
    if (isProduction) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
  };
}

// CSRF guard: a request that changes data must come from the Angular app's origin.
// Browsers always send an Origin header on cross-site POST/PUT/PATCH/DELETE, so a
// forged form on another site is rejected here. Tools like curl send no Origin and
// carry no browser cookies, so they aren't a CSRF risk.
const READ_ONLY = ['GET', 'HEAD', 'OPTIONS'];
function checkOrigin(allowedOrigin) {
  return (req, res, next) => {
    const origin = req.headers.origin;
    if (!READ_ONLY.includes(req.method) && origin && origin !== allowedOrigin) {
      return res.status(403).json({ message: 'Request blocked' });
    }
    next();
  };
}

module.exports = { securityHeaders, checkOrigin };
