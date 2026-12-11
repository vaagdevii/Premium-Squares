const authService = require('../services/auth.service');
const { env } = require('../config/env');
const { sendSuccess } = require('../utils/apiResponse');
const { signAdminToken, cookieOptions, cookieMaxAge } = require('../utils/token');

/** The token travels in an httpOnly cookie, so page scripts cannot read it. */
function startSession(res, admin) {
  const token = signAdminToken(admin);
  res.cookie(env.cookieName, token, { ...cookieOptions(), maxAge: cookieMaxAge(token) });
}

async function login(req, res) {
  const { email, password } = req.valid.body;
  const admin = await authService.login(email, password);
  startSession(res, admin);

  return sendSuccess(res, { message: 'Signed in', data: { admin } });
}

function logout(req, res) {
  res.clearCookie(env.cookieName, cookieOptions());
  return sendSuccess(res, { message: 'Signed out' });
}

function me(req, res) {
  return sendSuccess(res, { data: { admin: req.admin } });
}

/** Tells the sign-in page whether the first admin account still has to be created. */
async function setupStatus(req, res) {
  return sendSuccess(res, { data: { needed: await authService.setupNeeded() } });
}

async function setup(req, res) {
  const admin = await authService.createFirstAdmin(req.valid.body);
  startSession(res, admin);
  return sendSuccess(res, { status: 201, message: 'Admin account created', data: { admin } });
}

async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.valid.body;
  const admin = await authService.changePassword(req.admin.id, currentPassword, newPassword);
  // Other sessions are signed out; this one continues with a new token.
  startSession(res, admin);
  return sendSuccess(res, { message: 'Password changed' });
}

module.exports = { login, logout, me, setupStatus, setup, changePassword };
