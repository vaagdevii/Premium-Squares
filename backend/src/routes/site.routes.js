const { Router } = require('express');
const controller = require('../controllers/site.controller');
const { requireAdmin } = require('../middleware/auth');
const { uploadLimiter } = require('../middleware/rateLimiters');
const { validate } = require('../middleware/validate');
const schema = require('../validators/site.validators');

const router = Router();

router.get('/', controller.get);

router.put('/founder', requireAdmin, validate(schema.founderBody), controller.updateFounder);
router.put('/partners', requireAdmin, validate(schema.partnersBody), controller.updatePartners);

router.get('/mail', requireAdmin, controller.mailStatus);
// Saving checks the details with Gmail, so it shares the same limit.
router.put('/mail', requireAdmin, uploadLimiter, validate(schema.mailBody), controller.saveMail);
router.delete('/mail', requireAdmin, controller.removeMail);
// Rate limited so the button cannot be used to flood the inbox.
router.post('/mail/test', requireAdmin, uploadLimiter, controller.sendTestEmail);

module.exports = router;
