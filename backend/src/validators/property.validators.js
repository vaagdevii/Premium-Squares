const { PROPERTY_TYPES, PROPERTY_STATUSES, PROPERTY_SORTS, MAX_FEATURED } = require('../config/constants');
const { z, objectId, imageAddress, webAddress, optionalNumber, pagination } = require('./common');

const listQuery = z.object({
  q: z.string().trim().max(80).optional(),
  location: z.string().trim().max(160).optional(),
  type: z.enum(PROPERTY_TYPES).optional(),
  status: z.enum(PROPERTY_STATUSES).optional(),
  minPrice: optionalNumber(),
  maxPrice: optionalNumber(),
  // Exact bedroom count.
  beds: optionalNumber({ max: 50, integer: true }),
  // "This many or more".
  bedsMin: optionalNumber({ max: 50, integer: true }),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(PROPERTY_SORTS).optional(),
  ...pagination
});

const slugParams = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid property address')
    .max(200)
});

const textList = z
  .array(z.string().trim().min(1).max(80))
  .max(40)
  .transform((items) => [...new Set(items)]);

const nullableCount = z.preprocess(
  (value) => (value === '' || value === undefined ? null : value),
  z.number().int().min(0).max(50).nullable()
);

const image = z.object({
  url: imageAddress,
  publicId: z.string().trim().max(500).default(''),
  alt: z.string().trim().max(200).default('')
});

const propertyFields = {
  name: z.string().trim().min(2, 'Enter the property name').max(160),
  location: z.string().trim().min(2, 'Enter the location').max(160),
  city: z.string().trim().min(2, 'Enter the city').max(120),
  state: z.string().trim().min(2, 'Enter the state').max(120),
  price: z.number().min(0, 'Price cannot be negative').max(1e12),
  propertyType: z.enum(PROPERTY_TYPES),
  status: z.enum(PROPERTY_STATUSES),
  description: z.string().trim().min(20, 'Write at least 20 characters').max(6000),
  bedrooms: nullableCount,
  bathrooms: nullableCount,
  area: z.number().min(1, 'Enter the area in square feet').max(1e9),
  amenities: textList.default([]),
  features: textList.default([]),
  images: z.array(image).max(30).default([]),
  coverImage: z.union([z.literal(''), imageAddress]).default(''),
  mapUrl: webAddress.default(''),
  featured: z.boolean().default(false)
};

const createBody = z.object(propertyFields).strict();

// Every field optional, and no defaults: an omitted field is left untouched.
const updateBody = z
  .object({
    ...propertyFields,
    amenities: textList,
    features: textList,
    images: z.array(image).max(30),
    coverImage: z.union([z.literal(''), imageAddress]),
    mapUrl: webAddress,
    featured: z.boolean()
  })
  .partial()
  .strict()
  .refine((body) => Object.keys(body).length > 0, 'Nothing to update');

const featuredOrderBody = z
  .object({ ids: z.array(objectId).max(MAX_FEATURED) })
  .strict()
  .refine((body) => new Set(body.ids).size === body.ids.length, 'A property is listed twice');

module.exports = { listQuery, slugParams, createBody, updateBody, featuredOrderBody };
