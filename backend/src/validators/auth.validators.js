const { z } = require('./common');

const loginBody = z
  .object({
    email: z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address')),
    password: z.string().min(1, 'Enter your password').max(200)
  })
  .strict();

const setupBody = z
  .object({
    name: z.string().trim().min(2, 'Enter your name').max(120),
    email: z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address')),
    password: z.string().min(1, 'Enter a password').max(200)
  })
  .strict();

const passwordBody = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password').max(200),
    newPassword: z.string().min(1, 'Enter a new password').max(200)
  })
  .strict();

module.exports = { loginBody, setupBody, passwordBody };
