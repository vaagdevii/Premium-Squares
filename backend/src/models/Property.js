const mongoose = require('mongoose');
const { PROPERTY_TYPES, PROPERTY_STATUSES } = require('../config/constants');

// Only the address of each image is stored. The files themselves live with
// the storage provider (see services/storage).
const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true, maxlength: 2000 },
    // Identifier used to delete the file from storage. Empty for images that
    // were added as a plain link.
    publicId: { type: String, default: '', trim: true, maxlength: 500 },
    alt: { type: String, default: '', trim: true, maxlength: 200 }
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 200 },
    location: { type: String, required: true, trim: true, maxlength: 160 },
    city: { type: String, required: true, trim: true, maxlength: 120 },
    state: { type: String, required: true, trim: true, maxlength: 120 },
    price: { type: Number, required: true, min: 0 },
    propertyType: { type: String, required: true, enum: PROPERTY_TYPES },
    status: { type: String, required: true, enum: PROPERTY_STATUSES, default: 'Available' },
    description: { type: String, required: true, trim: true, maxlength: 6000 },
    bedrooms: { type: Number, default: null, min: 0, max: 50 },
    bathrooms: { type: Number, default: null, min: 0, max: 50 },
    area: { type: Number, required: true, min: 0 },
    amenities: { type: [String], default: [] },
    features: { type: [String], default: [] },
    images: { type: [imageSchema], default: [] },
    coverImage: { type: String, default: '', trim: true, maxlength: 2000 },
    mapUrl: { type: String, default: '', trim: true, maxlength: 2000 },
    featured: { type: Boolean, default: false },
    // Position within the featured list; lower comes first.
    featuredOrder: { type: Number, default: 0 },
    // Demonstration data created by the seed script, never a real listing.
    isSample: { type: Boolean, default: false }
  },
  { timestamps: true }
);

propertySchema.index({ featured: 1, featuredOrder: 1 });
propertySchema.index({ propertyType: 1, status: 1, price: 1 });
propertySchema.index({ location: 1 });
propertySchema.index({ createdAt: -1 });

propertySchema.set('toJSON', {
  transform(doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Property', propertySchema);
