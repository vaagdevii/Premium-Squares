const { ANALYTICS_EVENTS } = require('../config/constants');
const { z, objectId } = require('./common');

const trackBody = z
  .object({
    eventType: z.enum(ANALYTICS_EVENTS),
    // Path only. Query strings are dropped so search terms are never stored.
    page: z
      .string()
      .trim()
      .max(300)
      .transform((value) => value.split(/[?#]/)[0])
      .default(''),
    propertyId: z.union([objectId, z.literal(''), z.null()]).optional(),
    sessionId: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{8,64}$/, 'Invalid session')
      .optional()
  })
  .strict();

module.exports = { trackBody };
