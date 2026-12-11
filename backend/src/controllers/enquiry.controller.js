const enquiryService = require('../services/enquiry.service');
const analyticsService = require('../services/analytics.service');
const mailService = require('../services/mail.service');
const { sendSuccess } = require('../utils/apiResponse');
const { runInBackground } = require('../utils/background');

const THANKS = 'Thank you. We have received your enquiry and will be in touch shortly.';

/**
 * Emails the enquiry and records the outcome. Runs after the visitor has
 * been answered, so a slow mail server never keeps them waiting.
 */
async function notify(enquiry) {
  const emailStatus = await mailService.sendEnquiryNotification(enquiry);
  enquiry.emailStatus = emailStatus;
  await enquiry.save();
}

async function create(req, res) {
  const body = req.valid.body;

  // A filled honeypot means an automated form filler. Answer as if it
  // worked so the sender learns nothing, but store nothing.
  if (body.website) return sendSuccess(res, { status: 201, message: THANKS });

  // Saved first: the enquiry is in the admin portal whatever happens next.
  const enquiry = await enquiryService.create(body);

  runInBackground(
    notify(enquiry).catch((err) => console.error('[mail] Could not record the email outcome: ' + err.message))
  );
  runInBackground(
    analyticsService
      .track({ eventType: 'enquiry_submitted', page: '', propertyId: enquiry.propertyId })
      .catch((err) => console.error('[analytics] Could not record enquiry event:', err.message))
  );

  return sendSuccess(res, { status: 201, message: THANKS });
}

async function list(req, res) {
  return sendSuccess(res, { data: await enquiryService.list(req.valid.query) });
}

async function getById(req, res) {
  return sendSuccess(res, { data: { enquiry: await enquiryService.getById(req.valid.params.id) } });
}

async function update(req, res) {
  const enquiry = await enquiryService.updateStatus(req.valid.params.id, req.valid.body.status);
  return sendSuccess(res, { message: 'Enquiry updated', data: { enquiry } });
}

module.exports = { create, list, getById, update };
