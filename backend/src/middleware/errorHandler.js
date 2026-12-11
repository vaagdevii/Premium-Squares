const multer = require('multer');
const mongoose = require('mongoose');
const { env } = require('../config/env');
const { sendError } = require('../utils/apiResponse');

function notFoundHandler(req, res) {
  return sendError(res, { status: 404, message: 'Resource not found', error: 'NOT_FOUND' });
}

/** Turns known library errors into safe, consistent API responses. */
function describe(err) {
  if (err && err.isOperational) {
    return { status: err.status, message: err.message, error: err.code, details: err.details };
  }

  if (err instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: 'Each image must be ' + env.storage.maxFileSizeMb + ' MB or smaller.',
      LIMIT_FILE_COUNT: 'You can upload up to ' + env.storage.maxFilesPerRequest + ' images at a time.',
      LIMIT_UNEXPECTED_FILE: 'Unexpected file field.'
    };
    return { status: 400, message: messages[err.code] || 'The upload could not be processed.', error: 'UPLOAD_REJECTED' };
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((item) => ({ field: item.path, message: item.message }));
    return { status: 422, message: 'Please check the highlighted fields.', error: 'VALIDATION_FAILED', details };
  }

  if (err instanceof mongoose.Error.CastError) {
    return { status: 404, message: 'Resource not found', error: 'NOT_FOUND' };
  }

  if (err && err.code === 11000) {
    return { status: 409, message: 'That value is already in use.', error: 'DUPLICATE' };
  }

  if (err && err.type === 'entity.too.large') {
    return { status: 413, message: 'The request is too large.', error: 'PAYLOAD_TOO_LARGE' };
  }

  if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
    return { status: 400, message: 'The request could not be read.', error: 'BAD_REQUEST' };
  }

  return null;
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const known = describe(err);

  if (!known) {
    // Full detail goes to the server log only, never to the client.
    console.error('[error]', req.method, req.originalUrl, err);
    return sendError(res, {
      status: 500,
      message: 'Something went wrong. Please try again.',
      error: 'INTERNAL_ERROR'
    });
  }

  return sendError(res, known);
}

module.exports = { notFoundHandler, errorHandler };
