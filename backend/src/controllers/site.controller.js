const siteService = require('../services/site.service');
const mailService = require('../services/mail.service');
const { sendSuccess } = require('../utils/apiResponse');

async function get(req, res) {
  return sendSuccess(res, { data: await siteService.get() });
}

async function updateFounder(req, res) {
  const site = await siteService.updateFounder(req.valid.body);
  return sendSuccess(res, { message: 'Founder details saved', data: site });
}

async function updatePartners(req, res) {
  const site = await siteService.updatePartners(req.valid.body.partners);
  return sendSuccess(res, { message: 'Partners saved', data: site });
}

/** Tells the admin whether enquiry emails are set up, without any secrets. */
async function mailStatus(req, res) {
  return sendSuccess(res, { data: await mailService.status() });
}

async function saveMail(req, res) {
  const data = await mailService.saveSettings(req.valid.body);
  return sendSuccess(res, { message: 'Email settings saved', data });
}

async function removeMail(req, res) {
  const data = await mailService.clearSettings();
  return sendSuccess(res, { message: 'Enquiry emails turned off', data });
}

async function sendTestEmail(req, res) {
  await mailService.sendTest(req.admin);
  return sendSuccess(res, { message: 'Test email sent. Check the enquiry inbox.' });
}

module.exports = { get, updateFounder, updatePartners, mailStatus, saveMail, removeMail, sendTestEmail };
