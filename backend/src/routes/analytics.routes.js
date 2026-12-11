const { Router } = require('express');
const controller = require('../controllers/analytics.controller');
const { requireAdmin } = require('../middleware/auth');
const { analyticsLimiter } = require('../middleware/rateLimiters');
const { validate } = require('../middleware/validate');
const { trackBody } = require('../validators/analytics.validators');

const router = Router();

router.post('/track', analyticsLimiter, validate(trackBody), controller.track);
router.get('/dashboard', requireAdmin, controller.dashboard);

module.exports = router;
