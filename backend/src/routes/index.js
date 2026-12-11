const { Router } = require('express');

const router = Router();

router.use('/health', require('./health.routes'));
router.use('/auth', require('./auth.routes'));
router.use('/properties', require('./property.routes'));
router.use('/uploads', require('./upload.routes'));
router.use('/site', require('./site.routes'));
router.use('/enquiries', require('./enquiry.routes'));
router.use('/analytics', require('./analytics.routes'));

module.exports = router;
