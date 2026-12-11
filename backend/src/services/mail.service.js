const { env } = require('../config/env');
const MailSettings = require('../models/MailSettings');
const AppError = require('../utils/AppError');
const secretBox = require('../utils/secretBox');

const SEND_TIMEOUT_MS = 20000;
// Settings are read from the database at most this often, so a change made
// on one server instance reaches the others within a minute.
const SETTINGS_TTL_MS = 60000;
const SENDER_NAME = 'Premium Squares';

let cached = null;

/** The current email settings, including the app password. Server use only. */
async function loadSettings() {
  if (cached && Date.now() - cached.at < SETTINGS_TTL_MS) return cached.value;

  const doc = await MailSettings.findOne({ key: 'main' }).select('+appPasswordEnc').lean();
  const gmailUser = (doc && doc.gmailUser) || '';
  const password = doc && doc.appPasswordEnc ? secretBox.open(doc.appPasswordEnc) : '';
  const inbox = doc && doc.inbox && doc.inbox.length ? doc.inbox : gmailUser ? [gmailUser] : [];

  const value = {
    gmailUser,
    password,
    inbox,
    from: gmailUser ? SENDER_NAME + ' <' + gmailUser + '>' : '',
    enabled: Boolean(gmailUser && password)
  };
  cached = { at: Date.now(), value };
  return value;
}

function createTransporter(settings) {
  const nodemailer = require('nodemailer');

  // Automated tests build the message but never contact a mail server.
  if (env.nodeEnv === 'test') return nodemailer.createTransport({ jsonTransport: true });

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: settings.gmailUser, pass: settings.password },
    connectionTimeout: SEND_TIMEOUT_MS,
    greetingTimeout: SEND_TIMEOUT_MS,
    socketTimeout: SEND_TIMEOUT_MS
  });
}

/** What the admin portal may see: everything except the password. */
function publicView(settings) {
  return {
    enabled: settings.enabled,
    gmailUser: settings.gmailUser,
    from: settings.from,
    inbox: settings.inbox
  };
}

async function status() {
  return publicView(await loadSettings());
}

/**
 * Saves the Gmail address, app password and inbox entered in the admin
 * portal. The details are checked with Gmail first, so a mistyped password
 * is reported straight away and nothing wrong is stored.
 */
async function saveSettings({ gmailUser, appPassword, inbox }) {
  const current = await loadSettings();
  // An empty password keeps the saved one, but only for the same address.
  const password = appPassword || (gmailUser === current.gmailUser ? current.password : '');
  if (!password) {
    throw new AppError('Enter the Gmail app password.', 422, 'APP_PASSWORD_REQUIRED');
  }

  if (env.nodeEnv !== 'test') {
    try {
      await createTransporter({ gmailUser, password }).verify();
    } catch (err) {
      console.error('[mail] Gmail did not accept the settings: ' + err.message);
      const rejected = err.code === 'EAUTH' || err.responseCode === 535;
      throw new AppError(
        rejected
          ? 'Gmail did not accept this address and app password. Check both and try again.'
          : 'Gmail could not be reached to check these details. Please try again in a moment.',
        422,
        rejected ? 'MAIL_LOGIN_REJECTED' : 'MAIL_UNREACHABLE'
      );
    }
  }

  const recipients = [...new Set(inbox)].filter((address) => address !== gmailUser || inbox.length > 1);
  await MailSettings.findOneAndUpdate(
    { key: 'main' },
    { $set: { gmailUser, appPasswordEnc: secretBox.seal(password), inbox: recipients } },
    { upsert: true, setDefaultsOnInsert: true }
  );
  cached = null;
  return status();
}

/** Turns enquiry emails off and forgets the app password. */
async function clearSettings() {
  await MailSettings.deleteOne({ key: 'main' });
  cached = null;
  return status();
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

/** Headers are single lines. Line breaks in visitor input are removed. */
function oneLine(value, max = 120) {
  return String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
}

function formatDate(date) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(date);
}

function buildEnquiryEmail(enquiry) {
  const subject = oneLine('New enquiry: ' + (enquiry.propertyName || 'General') + ' · ' + enquiry.name, 180);
  const adminLink = env.mail.adminUrl + '/enquiries';

  const rows = [
    ['Name', enquiry.name],
    ['Phone', '+91 ' + enquiry.phone],
    ['Email', enquiry.email || 'Not given'],
    ['Property', enquiry.propertyName || 'General enquiry'],
    ['Preferred location', enquiry.locationPreference || 'Not given'],
    ['Received', formatDate(enquiry.createdAt || new Date())]
  ];

  const text = [
    'A new enquiry was sent through the website.',
    '',
    ...rows.map(([label, value]) => label + ': ' + value),
    '',
    'Message:',
    enquiry.message || '(no message)',
    '',
    'View it in the admin portal: ' + adminLink
  ].join('\n');

  // Every value from the visitor is escaped before it goes into the markup.
  const html =
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#17212b;max-width:600px">' +
    '<h2 style="margin:0 0 4px;color:#0b1f33;font-size:20px">New enquiry</h2>' +
    '<p style="margin:0 0 20px;color:#6b7785">Sent through the Premium Squares website.</p>' +
    '<table style="border-collapse:collapse;width:100%">' +
    rows
      .map(
        ([label, value]) =>
          '<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #e2e8ef;color:#6b7785;white-space:nowrap;vertical-align:top">' +
          escapeHtml(label) +
          '</td><td style="padding:8px 0;border-bottom:1px solid #e2e8ef">' +
          escapeHtml(value) +
          '</td></tr>'
      )
      .join('') +
    '</table>' +
    '<p style="margin:20px 0 6px;color:#6b7785">Message</p>' +
    '<p style="margin:0;padding:14px 16px;background:#f5f8fb;border-radius:6px;white-space:pre-wrap">' +
    escapeHtml(enquiry.message || '(no message)') +
    '</p>' +
    '<p style="margin:24px 0 0"><a href="' +
    escapeHtml(adminLink) +
    '" style="display:inline-block;padding:11px 20px;background:#0b1f33;color:#ffffff;text-decoration:none;border-radius:6px">Open in admin portal</a></p>' +
    '</div>';

  return { subject, text, html };
}

/**
 * Emails the enquiry to the inbox. Resolves to "sent", "failed" or "off";
 * it never throws, because an email problem must not lose an enquiry that
 * has already been saved.
 */
async function sendEnquiryNotification(enquiry) {
  try {
    const settings = await loadSettings();
    if (!settings.enabled) return 'off';

    const message = buildEnquiryEmail(enquiry);
    await createTransporter(settings).sendMail({
      from: settings.from,
      to: settings.inbox,
      // Replying in the mail program answers the person who enquired.
      replyTo: enquiry.email ? { name: oneLine(enquiry.name), address: enquiry.email } : undefined,
      ...message
    });
    return 'sent';
  } catch (err) {
    console.error('[mail] Enquiry email could not be sent: ' + err.message);
    return 'failed';
  }
}

/** Sends a test message so the settings can be checked from the admin. */
async function sendTest(admin) {
  const settings = await loadSettings();
  if (!settings.enabled) {
    throw new AppError('Email is not set up yet. Add the Gmail address and app password first.', 409, 'MAIL_NOT_CONFIGURED');
  }

  try {
    await createTransporter(settings).sendMail({
      from: settings.from,
      to: settings.inbox,
      subject: 'Premium Squares: test email',
      text:
        'This is a test email from the Premium Squares admin portal.\n\n' +
        'If you are reading this, enquiry emails are set up correctly.\n\n' +
        'Requested by ' + oneLine(admin.name) + ' at ' + formatDate(new Date()) + '.'
    });
  } catch (err) {
    console.error('[mail] Test email failed: ' + err.message);
    // The reason is useful to the admin and contains no secret.
    throw new AppError('The test email could not be sent: ' + oneLine(err.message, 200), 422, 'MAIL_FAILED');
  }
}

module.exports = { status, saveSettings, clearSettings, sendEnquiryNotification, sendTest, buildEnquiryEmail };
