const { ENQUIRY_STATUSES } = require('../config/constants');
const { z, objectId, pagination } = require('./common');

/** Accepts common ways of writing an Indian mobile number and stores 10 digits. */
const indianPhone = z
  .string()
  .trim()
  .max(20)
  .transform((value) => value.replace(/[\s\-().]/g, ''))
  .refine((value) => /^(?:\+91|91|0)?[6-9]\d{9}$/.test(value), 'Enter a valid 10-digit mobile number')
  .transform((value) => value.slice(-10));

const optionalEmail = z.union([
  z.literal(''),
  z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address'))
]);

const createBody = z
  .object({
    name: z.string().trim().min(2, 'Enter your name').max(120),
    phone: indianPhone,
    email: optionalEmail.default(''),
    propertyId: z.union([objectId, z.literal(''), z.null()]).optional(),
    locationPreference: z.string().trim().max(160).default(''),
    message: z.string().trim().max(2000).default(''),
    // Honeypot. Real visitors never see or fill this field.
    website: z.string().max(200).optional()
  })
  .strict();

const listQuery = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  q: z.string().trim().max(80).optional(),
  ...pagination
});

const updateBody = z.object({ status: z.enum(ENQUIRY_STATUSES) }).strict();

module.exports = { createBody, listQuery, updateBody };
