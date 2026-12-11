const { Router } = require('express');
const multer = require('multer');
const controller = require('../controllers/upload.controller');
const { env } = require('../config/env');
const { requireAdmin } = require('../middleware/auth');
const { uploadLimiter } = require('../middleware/rateLimiters');
const { ALLOWED_MIME_TYPES } = require('../services/storage/imageFile');
const AppError = require('../utils/AppError');

// Files are held in memory only long enough to be checked and passed to
// the storage provider. Size and count are capped to bound memory use.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.storage.maxFileSizeMb * 1024 * 1024,
    files: env.storage.maxFilesPerRequest
  },
  fileFilter(req, file, callback) {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) return callback(null, true);
    callback(new AppError('Only JPG, PNG, WebP and AVIF images can be uploaded.', 400, 'UPLOAD_REJECTED'));
  }
});

const router = Router();

// requireAdmin runs first, so an anonymous request is refused before any
// file is read.
router.post('/images', requireAdmin, uploadLimiter, upload.array('images', env.storage.maxFilesPerRequest), controller.uploadImages);

module.exports = router;
