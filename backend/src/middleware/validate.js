const AppError = require('../utils/AppError');

/**
 * Validates one part of the request against a zod schema and replaces it
 * with the parsed result, so handlers only ever see clean, typed input.
 *
 * Express 5 exposes req.query as a read-only getter, so parsed values are
 * placed on req.valid instead: req.valid.body, req.valid.query, req.valid.params.
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }));
      const error = new AppError('Please check the highlighted fields.', 422, 'VALIDATION_FAILED');
      error.details = details;
      throw error;
    }
    req.valid = { ...(req.valid || {}), [source]: result.data };
    next();
  };
}

module.exports = { validate };
