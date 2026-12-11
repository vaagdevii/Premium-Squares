const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const AppError = require('../utils/AppError');

const BCRYPT_ROUNDS = 12;

// Compared against when the email is unknown, so a sign-in attempt takes
// the same time whether or not the account exists.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/** Password rules for admin accounts, shared by the seed script. */
function assertStrongPassword(password) {
  const value = String(password || '');
  const strong = value.length >= 10 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value);
  if (!strong) {
    throw new AppError(
      'The password must be at least 10 characters and include an upper-case letter, a lower-case letter and a number.',
      422,
      'WEAK_PASSWORD'
    );
  }
}

async function login(email, password) {
  const admin = await Admin.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, admin ? admin.passwordHash : DUMMY_HASH);

  // One message for both cases: never reveal which emails have accounts.
  if (!admin || !matches) {
    throw new AppError('The email or password is incorrect.', 401, 'INVALID_CREDENTIALS');
  }
  return admin;
}

/** True while the database has no admin account at all. */
async function setupNeeded() {
  return (await Admin.estimatedDocumentCount()) === 0 && (await Admin.countDocuments({})) === 0;
}

/**
 * Creates the very first admin account. Refused as soon as any admin
 * exists, so it cannot be used to add or take over an account later.
 */
async function createFirstAdmin({ name, email, password }) {
  if (!(await setupNeeded())) {
    throw new AppError('An admin account already exists. Please sign in.', 409, 'SETUP_DONE');
  }
  assertStrongPassword(password);
  return Admin.create({ name, email, passwordHash: await hashPassword(password), role: 'admin' });
}

/** Changes the signed-in admin's password after checking the current one. */
async function changePassword(adminId, currentPassword, newPassword) {
  const admin = await Admin.findById(adminId).select('+passwordHash');
  if (!admin || !(await bcrypt.compare(currentPassword, admin.passwordHash))) {
    throw new AppError('The current password is incorrect.', 400, 'WRONG_PASSWORD');
  }
  if (currentPassword === newPassword) {
    throw new AppError('Choose a password that is different from the current one.', 422, 'SAME_PASSWORD');
  }
  assertStrongPassword(newPassword);

  admin.passwordHash = await hashPassword(newPassword);
  // Token times are whole seconds, so this is rounded down to match.
  admin.passwordChangedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  await admin.save();
  return admin;
}

module.exports = { login, hashPassword, assertStrongPassword, setupNeeded, createFirstAdmin, changePassword };
