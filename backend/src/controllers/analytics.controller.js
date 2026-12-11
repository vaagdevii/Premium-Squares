const analyticsService = require('../services/analytics.service');
const { sendSuccess } = require('../utils/apiResponse');

async function track(req, res) {
  await analyticsService.track(req.valid.body);
  return sendSuccess(res, { status: 202, message: 'Recorded' });
}

async function dashboard(req, res) {
  return sendSuccess(res, { data: await analyticsService.dashboard() });
}

module.exports = { track, dashboard };
