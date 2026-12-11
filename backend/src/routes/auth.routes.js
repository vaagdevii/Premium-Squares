const { Router } = require('express');
const controller = require('../controllers/auth.controller');
const { requireAdmin } = require('../middleware/auth');
const { loginLimiter, passwordLimiter, setupLimiter } = require('../middleware/rateLimiters');
const { validate } = require('../middleware/validate');
const { loginBody, setupBody, passwordBody } = require('../validators/auth.validators');

const router = Router();

router.post('/login', loginLimiter, validate(loginBody), controller.login);
router.post('/logout', controller.logout);
router.get('/me', requireAdmin, controller.me);

// First-time setup: only works while no admin account exists.
router.get('/setup', controller.setupStatus);
router.post('/setup', setupLimiter, validate(setupBody), controller.setup);

router.post('/password', requireAdmin, passwordLimiter, validate(passwordBody), controller.changePassword);

module.exports = router;
