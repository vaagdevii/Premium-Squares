const { z } = require('zod');

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid identifier');

const idParams = z.object({ id: objectId });

/** A web address, or a site-relative path such as /images/photo.jpg. */
const imageAddress = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => /^https?:\/\/\S+$/i.test(value) || /^\/[^\s/][^\s]*$/.test(value), 'Enter a valid image address');

const webAddress = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => value === '' || /^https?:\/\/\S+$/i.test(value), 'Enter a valid web address starting with http:// or https://');

/** Query-string numbers arrive as text; empty means "not provided". */
function optionalNumber({ min = 0, max = Number.MAX_SAFE_INTEGER, integer = false } = {}) {
  return z.preprocess(
    (value) => (value === '' || value === undefined || value === null ? undefined : Number(value)),
    (integer ? z.number().int() : z.number()).min(min).max(max).optional()
  );
}

const pagination = {
  page: optionalNumber({ min: 1, max: 100000, integer: true }),
  limit: optionalNumber({ min: 1, max: 48, integer: true })
};

module.exports = { z, objectId, idParams, imageAddress, webAddress, optionalNumber, pagination };
