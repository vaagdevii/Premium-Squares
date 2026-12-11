const Admin = require('../models/Admin');
const AppError = require('../utils/AppError');
const { env } = require('../config/env');
const { verifyAdminToken } = require('../utils/token');

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function readToken(req) {
  const fromCookie = req.cookies && req.cookies[env.cookieName];
  if (fromCookie) return { token: fromCookie, viaCookie: true };

  const header = req.get('authorization') || '';
  if (header.startsWith('Bearer ')) return { token: header.slice(7).trim(), viaCookie: false };

  return { token: '', viaCookie: false };
}

/** Allows the request only for a signed-in admin. */
async function requireAdmin(req, res, next) {
  const { token, viaCookie } = readToken(req);
  const payload = verifyAdminToken(token);
  if (!payload) throw new AppError('Please sign in to continue.', 401, 'UNAUTHENTICATED');

  // A cookie is sent automatically by the browser, so a forged cross-site
  // form could ride on it. A custom header cannot be added by such a form,
  // and cross-origin scripts are already blocked by the CORS policy.
  if (viaCookie && UNSAFE_METHODS.has(req.method) && req.get('x-requested-with') !== 'XMLHttpRequest') {
    throw new AppError('This request could not be verified.', 403, 'CSRF_CHECK_FAILED');
  }

  const admin = await Admin.findById(payload.sub);
  if (!admin) throw new AppError('Please sign in to continue.', 401, 'UNAUTHENTICATED');

  // Changing the password signs out every session that began before it.
  if (admin.passwordChangedAt && payload.iat * 1000 < admin.passwordChangedAt.getTime()) {
    throw new AppError('Please sign in to continue.', 401, 'UNAUTHENTICATED');
  }

  req.admin = admin;
  next();
}

module.exports = { requireAdmin };
