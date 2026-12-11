/**
 * Slows down password guessing: after 10 failed sign-ins from one IP address,
 * that address must wait 15 minutes. Counts live in memory and reset when the
 * server restarts, which is fine for a single-server app.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;
const failures = new Map(); // ip -> { count, resetAt }

function current(ip) {
  const entry = failures.get(ip);
  if (entry && entry.resetAt <= Date.now()) {
    failures.delete(ip); // window expired
    return null;
  }
  return entry || null;
}

// Route middleware: blocks the request once the limit is reached.
function loginLimiter(req, res, next) {
  const entry = current(req.ip);
  if (entry && entry.count >= MAX_FAILURES) {
    const seconds = Math.ceil((entry.resetAt - Date.now()) / 1000);
    res.set('Retry-After', String(seconds));
    return res.status(429).json({ message: `Too many sign-in attempts. Try again in ${Math.ceil(seconds / 60)} min.` });
  }
  next();
}

function recordFailure(ip) {
  const entry = current(ip) || { count: 0, resetAt: Date.now() + WINDOW_MS };
  entry.count += 1;
  failures.set(ip, entry);
}

function clearFailures(ip) {
  failures.delete(ip);
}

module.exports = { loginLimiter, recordFailure, clearFailures };
