const { Router } = require('express');
const controller = require('../controllers/property.controller');
const { requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParams } = require('../validators/common');
const schema = require('../validators/property.validators');

const router = Router();

// Fixed paths come before "/:slug" so they are not read as a slug.
router.get('/', validate(schema.listQuery, 'query'), controller.list);
router.get('/featured', controller.featured);
router.get('/locations', controller.locations);

router.put('/featured/order', requireAdmin, validate(schema.featuredOrderBody), controller.reorderFeatured);
router.get('/id/:id', requireAdmin, validate(idParams, 'params'), controller.getById);

router.post('/', requireAdmin, validate(schema.createBody), controller.create);
router.put('/:id', requireAdmin, validate(idParams, 'params'), validate(schema.updateBody), controller.update);
router.delete('/:id', requireAdmin, validate(idParams, 'params'), controller.remove);

router.get('/:slug/similar', validate(schema.slugParams, 'params'), controller.similar);
router.get('/:slug', validate(schema.slugParams, 'params'), controller.getBySlug);

module.exports = router;
