const { isDatabaseReady } = require('../config/db');
const { sendSuccess } = require('../utils/apiResponse');

function getHealth(req, res) {
  return sendSuccess(res, {
    message: 'Premium Squares API is running',
    data: { database: isDatabaseReady() ? 'connected' : 'not connected', uptimeSeconds: Math.round(process.uptime()) }
  });
}

module.exports = { getHealth };
