const mongoose = require('mongoose');
const { ANALYTICS_EVENTS } = require('../config/constants');

/**
 * Lightweight first-party analytics. No IP address, user agent or personal
 * detail is stored; the session identifier is a random value generated in
 * the visitor's browser.
 */
const analyticsEventSchema = new mongoose.Schema(
  {
    eventType: { type: String, required: true, enum: ANALYTICS_EVENTS },
    page: { type: String, default: '', trim: true, maxlength: 300 },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null },
    sessionId: { type: String, default: '', trim: true, maxlength: 64 }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

analyticsEventSchema.index({ eventType: 1, createdAt: -1 });
analyticsEventSchema.index({ propertyId: 1, eventType: 1 });

module.exports = mongoose.model('AnalyticsEvent', analyticsEventSchema);
