const Enquiry = require('../models/Enquiry');
const Property = require('../models/Property');
const AppError = require('../utils/AppError');

const PAGE_SIZE = 20;

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function create(input) {
  let property = null;
  if (input.propertyId) {
    property = await Property.findById(input.propertyId).select('name');
    // An enquiry is still worth keeping if the property has since gone.
  }

  return Enquiry.create({
    name: input.name,
    phone: input.phone,
    email: input.email,
    propertyId: property ? property._id : null,
    propertyName: property ? property.name : '',
    locationPreference: input.locationPreference,
    message: input.message
  });
}

async function list(query) {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: pattern }, { phone: pattern }, { email: pattern }, { propertyName: pattern }];
  }

  const pageSize = query.limit || PAGE_SIZE;
  const total = await Enquiry.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(query.page || 1, totalPages);

  const items = await Enquiry.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize);

  return { items, total, page, pageSize, totalPages };
}

async function getById(id) {
  const enquiry = await Enquiry.findById(id);
  if (!enquiry) throw new AppError('This enquiry could not be found.', 404, 'ENQUIRY_NOT_FOUND');
  return enquiry;
}

async function updateStatus(id, status) {
  const enquiry = await getById(id);
  enquiry.status = status;
  await enquiry.save();
  return enquiry;
}

module.exports = { create, list, getById, updateStatus };
