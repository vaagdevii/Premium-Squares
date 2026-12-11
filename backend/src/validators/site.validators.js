const { z, imageAddress, webAddress } = require('./common');

const MAX_PARTNERS = 24;

// An empty address means "no image".
const image = z
  .object({
    url: z.union([z.literal(''), imageAddress]).default(''),
    publicId: z.string().trim().max(500).default('')
  })
  .strict()
  .default({ url: '', publicId: '' });

const founderBody = z
  .object({
    name: z.string().trim().max(120).default(''),
    role: z.string().trim().max(120).default(''),
    message: z.string().trim().max(3000).default(''),
    photo: image
  })
  .strict();

const partner = z
  .object({
    name: z.string().trim().min(1, 'Enter the partner\'s name').max(120),
    logo: image,
    website: webAddress.default('')
  })
  .strict();

const partnersBody = z
  .object({
    partners: z.array(partner).max(MAX_PARTNERS, 'You can list up to ' + MAX_PARTNERS + ' partners')
  })
  .strict();

const emailAddress = z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address'));

const mailBody = z
  .object({
    gmailUser: emailAddress,
    // Google shows the app password in four groups; spaces are ignored.
    // Empty keeps the one already saved.
    appPassword: z
      .string()
      .max(60)
      .transform((value) => value.replace(/\s+/g, ''))
      .refine((value) => value === '' || /^[a-z]{16}$/i.test(value), 'A Gmail app password is 16 letters')
      .default(''),
    inbox: z.array(emailAddress).max(5, 'You can list up to 5 inbox addresses').default([])
  })
  .strict();

module.exports = { founderBody, partnersBody, mailBody, MAX_PARTNERS };
