const mongoose = require('mongoose');
const { ADMIN_ROLES } = require('../config/constants');

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // Excluded from queries unless explicitly selected.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ADMIN_ROLES, default: 'admin' },
    // Sessions that began before this moment are no longer accepted.
    passwordChangedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

adminSchema.set('toJSON', {
  transform(doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    delete ret.passwordChangedAt;
    return ret;
  }
});

module.exports = mongoose.model('Admin', adminSchema);
