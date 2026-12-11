const mongoose = require('mongoose');
const { ENQUIRY_STATUSES } = require('../config/constants');

const enquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, default: '', lowercase: true, trim: true, maxlength: 254 },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null },
    // Copied at submission so the enquiry stays readable if the property is
    // later renamed or deleted.
    propertyName: { type: String, default: '', trim: true, maxlength: 160 },
    locationPreference: { type: String, default: '', trim: true, maxlength: 160 },
    message: { type: String, default: '', trim: true, maxlength: 2000 },
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'new' },
    // Whether the notification email was delivered to the mail server.
    // "off" means email is not configured.
    emailStatus: { type: String, enum: ['pending', 'sent', 'failed', 'off'], default: 'pending' }
  },
  { timestamps: true }
);

enquirySchema.index({ createdAt: -1 });
enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ propertyId: 1 });

enquirySchema.set('toJSON', {
  transform(doc, ret) {
    ret.id = String(ret._id);
    ret.propertyId = ret.propertyId ? String(ret.propertyId) : null;
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Enquiry', enquirySchema);
