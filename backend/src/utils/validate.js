/**
 * Small input helpers. Request bodies and query strings come from the outside
 * world, so every value is checked before it reaches a MongoDB query.
 */

// A MongoDB ObjectId: exactly 24 hex characters, as a string (never an object).
const isId = (value) => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

// Returns the value only if it's one of the allowed strings.
const oneOf = (value, allowed) => (typeof value === 'string' && allowed.includes(value) ? value : undefined);

// A trimmed string capped at `max` characters, or undefined for anything that isn't a string.
const text = (value, max = 200) => (typeof value === 'string' ? value.trim().slice(0, max) : undefined);

// Copies only the listed keys (protects against mass assignment: extra fields are dropped).
const pick = (source, keys) => {
  const out = {};
  for (const key of keys) if (source && source[key] !== undefined) out[key] = source[key];
  return out;
};

// Escapes regex special characters so a search for "a.b" matches a literal dot.
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// An error with an HTTP status, picked up by middleware/error.js.
const httpError = (status, message) => Object.assign(new Error(message), { status });

module.exports = { isId, oneOf, text, pick, escapeRegex, httpError };
