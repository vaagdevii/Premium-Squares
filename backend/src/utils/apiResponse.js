function sendSuccess(res, { status = 200, message = 'OK', data = {} } = {}) {
  return res.status(status).json({ success: true, message, data });
}

function sendError(res, { status = 500, message = 'Something went wrong', error = 'INTERNAL_ERROR', details } = {}) {
  const body = { success: false, message, error };
  if (Array.isArray(details) && details.length) body.details = details;
  return res.status(status).json(body);
}

module.exports = { sendSuccess, sendError };
