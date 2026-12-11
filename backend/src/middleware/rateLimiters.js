const { rateLimit } = require('express-rate-limit');

function limiter({ windowMinutes, max, message }) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler(req, res) {
      res.status(429).json({ success: false, message, error: 'TOO_MANY_REQUESTS' });
    }
  });
}

/** Slows down password guessing. */
const loginLimiter = limiter({
  windowMinutes: 15,
  max: 10,
  message: 'Too many sign-in attempts. Please wait a few minutes and try again.'
});

/** Slows down guessing of the current password when changing it. */
const passwordLimiter = limiter({
  windowMinutes: 15,
  max: 10,
  message: 'Too many attempts. Please wait a few minutes and try again.'
});

/** First-time setup is used once; nobody needs many attempts. */
const setupLimiter = limiter({
  windowMinutes: 15,
  max: 10,
  message: 'Too many attempts. Please wait a few minutes and try again.'
});

/** Limits form spam from a single address. */
const enquiryLimiter = limiter({
  windowMinutes: 60,
  max: 10,
  message: 'You have sent several enquiries already. Please try again later.'
});

const analyticsLimiter = limiter({
  windowMinutes: 1,
  max: 120,
  message: 'Too many requests.'
});

const uploadLimiter = limiter({
  windowMinutes: 15,
  max: 60,
  message: 'Too many uploads. Please wait a few minutes and try again.'
});

module.exports = { loginLimiter, passwordLimiter, setupLimiter, enquiryLimiter, analyticsLimiter, uploadLimiter };
