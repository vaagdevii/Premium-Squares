// Production configuration. Public values only — never put secrets here.
export const environment = {
  production: true,
  // The API is served by the same site under /api (see vercel.json), so the
  // admin session cookie works on any address the site is reached at.
  apiUrl: '/api',
  // International format, digits only, e.g. 919876543210
  whatsappNumber: ''
};
