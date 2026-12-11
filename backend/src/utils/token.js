const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

const ALGORITHM = 'HS256';

function signAdminToken(admin) {
  return jwt.sign({ role: admin.role }, env.jwtSecret, {
    subject: String(admin.id || admin._id),
    expiresIn: env.jwtExpiresIn,
    algorithm: ALGORITHM
  });
}

/** Returns the payload, or null when the token is missing, altered or expired. */
function verifyAdminToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, env.jwtSecret, { algorithms: [ALGORITHM] });
  } catch {
    return null;
  }
}

function cookieOptions() {
  const sameSite = env.cookieSameSite;
  return {
    httpOnly: true,
    // Browsers only accept SameSite=None together with Secure.
    secure: env.isProduction || sameSite === 'none',
    sameSite,
    path: '/api'
  };
}

/** Lifetime of the cookie in milliseconds, matching the token expiry. */
function cookieMaxAge(token) {
  const payload = jwt.decode(token);
  return payload && payload.exp ? Math.max(0, payload.exp * 1000 - Date.now()) : undefined;
}

module.exports = { signAdminToken, verifyAdminToken, cookieOptions, cookieMaxAge };
