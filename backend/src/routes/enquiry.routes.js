const { Router } = require('express');
const controller = require('../controllers/enquiry.controller');
const { requireAdmin } = require('../middleware/auth');
const { enquiryLimiter } = require('../middleware/rateLimiters');
const { validate } = require('../middleware/validate');
const { idParams } = require('../validators/common');
const schema = require('../validators/enquiry.validators');

const router = Router();

router.post('/', enquiryLimiter, validate(schema.createBody), controller.create);

router.get('/', requireAdmin, validate(schema.listQuery, 'query'), controller.list);
router.get('/:id', requireAdmin, validate(idParams, 'params'), controller.getById);
router.put('/:id', requireAdmin, validate(idParams, 'params'), validate(schema.updateBody), controller.update);

module.exports = router;
