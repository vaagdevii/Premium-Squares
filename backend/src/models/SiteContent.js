const mongoose = require('mongoose');

// As with property photos, only the address of each image is stored.
const imageSchema = new mongoose.Schema(
  {
    url: { type: String, default: '', trim: true, maxlength: 2000 },
    publicId: { type: String, default: '', trim: true, maxlength: 500 }
  },
  { _id: false }
);

const partnerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    logo: { type: imageSchema, default: () => ({}) },
    // Optional. When present the logo links to it.
    website: { type: String, default: '', trim: true, maxlength: 2000 }
  },
  { _id: false }
);

/**
 * Content of the public site that the admin can edit. There is exactly one
 * document, identified by `key`.
 */
const siteContentSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true, immutable: true },
    founder: {
      name: { type: String, default: '', trim: true, maxlength: 120 },
      role: { type: String, default: '', trim: true, maxlength: 120 },
      message: { type: String, default: '', trim: true, maxlength: 3000 },
      photo: { type: imageSchema, default: () => ({}) }
    },
    // Shown in this order.
    partners: { type: [partnerSchema], default: [] }
  },
  { timestamps: true }
);

module.exports = mongoose.model('SiteContent', siteContentSchema);
