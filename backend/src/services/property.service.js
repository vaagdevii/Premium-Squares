const Property = require('../models/Property');
const AppError = require('../utils/AppError');
const { uniqueSlug } = require('../utils/slug');
const { removeImages } = require('./storage');
const { PAGE_SIZE_DEFAULT, MAX_FEATURED } = require('../config/constants');

/** Fields a listing card needs. Keeps list responses small. */
const SUMMARY_FIELDS =
  'name slug location city price propertyType status bedrooms bathrooms area coverImage featured featuredOrder isSample createdAt';

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  'price-asc': { price: 1, _id: 1 },
  'price-desc': { price: -1, _id: 1 }
};

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildFilter(query) {
  const filter = {};

  if (query.q) {
    // Every word must appear in one of the searchable fields.
    filter.$and = query.q
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 6)
      .map((term) => {
        const pattern = new RegExp(escapeRegex(term), 'i');
        return { $or: [{ name: pattern }, { location: pattern }, { city: pattern }, { propertyType: pattern }] };
      });
  }

  if (query.location) filter.location = query.location;
  if (query.type) filter.propertyType = query.type;
  if (query.status) filter.status = query.status;
  if (query.featured) filter.featured = query.featured === 'true';

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
    // The upper bound is exclusive so adjoining price bands never overlap.
    if (query.maxPrice !== undefined) filter.price.$lt = query.maxPrice;
  }

  if (query.beds !== undefined) filter.bedrooms = query.beds;
  else if (query.bedsMin !== undefined) filter.bedrooms = { $gte: query.bedsMin };

  return filter;
}

async function list(query) {
  const filter = buildFilter(query);
  const pageSize = query.limit || PAGE_SIZE_DEFAULT;

  const total = await Property.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(query.page || 1, totalPages);

  const items = await Property.find(filter)
    .select(SUMMARY_FIELDS)
    .sort(SORTS[query.sort] || SORTS.newest)
    .skip((page - 1) * pageSize)
    .limit(pageSize);

  return { items, total, page, pageSize, totalPages };
}

function featured() {
  return Property.find({ featured: true })
    .select(SUMMARY_FIELDS)
    .sort({ featuredOrder: 1, createdAt: -1 })
    .limit(MAX_FEATURED);
}

async function locations() {
  const values = await Property.distinct('location');
  return values.filter(Boolean).sort((a, b) => a.localeCompare(b));
}

async function getBySlug(slug) {
  const property = await Property.findOne({ slug });
  if (!property) throw new AppError('This property could not be found.', 404, 'PROPERTY_NOT_FOUND');
  return property;
}

async function getById(id) {
  const property = await Property.findById(id);
  if (!property) throw new AppError('This property could not be found.', 404, 'PROPERTY_NOT_FOUND');
  return property;
}

/** Properties that share a locality or type, ranked by closeness in price. */
async function similar(slug, limit = 3) {
  const property = await getBySlug(slug);

  const candidates = await Property.find({
    _id: { $ne: property._id },
    status: { $ne: 'Sold' },
    $or: [{ location: property.location }, { propertyType: property.propertyType }]
  })
    .select(SUMMARY_FIELDS)
    .limit(60);

  const score = (candidate) => {
    const priceGap = property.price > 0 ? Math.abs(candidate.price - property.price) / property.price : 1;
    return (
      (candidate.location === property.location ? 2 : 0) +
      (candidate.propertyType === property.propertyType ? 2 : 0) +
      Math.max(0, 1 - priceGap)
    );
  };

  return candidates.sort((a, b) => score(b) - score(a)).slice(0, limit);
}

/** The cover must be one of the property's own images; default to the first. */
function resolveCover(images, coverImage) {
  if (!images.length) return '';
  return images.some((image) => image.url === coverImage) ? coverImage : images[0].url;
}

async function nextFeaturedOrder() {
  const last = await Property.findOne({ featured: true }).sort({ featuredOrder: -1 }).select('featuredOrder');
  return last ? last.featuredOrder + 1 : 0;
}

async function assertFeaturedCapacity(excludeId = null) {
  const count = await Property.countDocuments({ featured: true, ...(excludeId ? { _id: { $ne: excludeId } } : {}) });
  if (count >= MAX_FEATURED) {
    throw new AppError(
      'You can feature up to ' + MAX_FEATURED + ' properties. Remove one before adding another.',
      409,
      'FEATURED_LIMIT'
    );
  }
}

async function create(input) {
  if (input.featured) await assertFeaturedCapacity();

  return Property.create({
    ...input,
    slug: await uniqueSlug(Property, input.name),
    coverImage: resolveCover(input.images, input.coverImage),
    featuredOrder: input.featured ? await nextFeaturedOrder() : 0
  });
}

async function update(id, input) {
  const property = await getById(id);
  const previousImageIds = property.images.map((image) => image.publicId);

  if (input.featured === true && !property.featured) {
    await assertFeaturedCapacity(property._id);
    property.featuredOrder = await nextFeaturedOrder();
  }

  // The address stays stable when a property is renamed, so existing links
  // and search results keep working.
  Object.assign(property, input);

  if (input.images !== undefined || input.coverImage !== undefined) {
    property.coverImage = resolveCover(property.images, property.coverImage);
  }

  await property.save();

  if (input.images !== undefined) {
    const kept = new Set(property.images.map((image) => image.publicId));
    await removeImages(previousImageIds.filter((publicId) => publicId && !kept.has(publicId)));
  }

  return property;
}

async function remove(id) {
  const property = await getById(id);
  await property.deleteOne();
  await removeImages(property.images.map((image) => image.publicId));
  return property;
}

/** Sets the order of the featured list. `ids` is the full list, first to last. */
async function reorderFeatured(ids) {
  const found = await Property.countDocuments({ _id: { $in: ids }, featured: true });
  if (found !== ids.length) {
    throw new AppError('The list includes a property that is not featured.', 422, 'INVALID_FEATURED_LIST');
  }

  await Property.bulkWrite(
    ids.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { $set: { featuredOrder: index } } } }))
  );
  return featured();
}

module.exports = { list, featured, locations, getBySlug, getById, similar, create, update, remove, reorderFeatured };
