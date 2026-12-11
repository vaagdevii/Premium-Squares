const mongoose = require('mongoose');

/**
 * Gmail details used to send enquiry emails. They are entered in the admin
 * portal. There is exactly one document, identified by `key`.
 */
const mailSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true, immutable: true },
    // The Gmail (or Google Workspace) address emails are sent from.
    gmailUser: { type: String, default: '', lowercase: true, trim: true, maxlength: 254 },
    // The Gmail app password, encrypted. Never returned by the API.
    appPasswordEnc: { type: String, default: '', select: false },
    // Where enquiry emails are delivered. Empty means the Gmail address itself.
    inbox: { type: [String], default: [] }
  },
  { timestamps: true }
);

module.exports = mongoose.model('MailSettings', mailSettingsSchema);
