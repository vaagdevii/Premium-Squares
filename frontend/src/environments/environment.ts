// Production configuration. Public values only — never put secrets here.
export const environment = {
  production: true,
  // The API runs on Render under this subdomain. Being on the same site as
  // premiumsquares.in lets the admin's SameSite=Lax session cookie work.
  apiUrl: 'https://api.premiumsquares.in/api',
  // International format, digits only, e.g. 919876543210
  whatsappNumber: ''
};
