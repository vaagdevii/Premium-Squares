const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

function list(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT) || 4000,

  mongoUri: process.env.MONGODB_URI || '',
  // Development convenience: run a local MongoDB that needs no install.
  // Ignored in production.
  useMemoryDb: !isProduction && String(process.env.USE_MEMORY_DB || '').toLowerCase() === 'true',

  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  cookieName: 'ps_admin',
  // "lax" suits a frontend and API on the same site (for example
  // example.com and api.example.com). Use "none" only when they are on
  // unrelated domains; that also forces the Secure flag.
  cookieSameSite: ['lax', 'strict', 'none'].includes(process.env.COOKIE_SAMESITE) ? process.env.COOKIE_SAMESITE : 'lax',

  frontendUrls: list(process.env.FRONTEND_URL || 'http://localhost:4200'),
  publicApiUrl: (process.env.PUBLIC_API_URL || '').replace(/\/$/, ''),
  whatsappNumber: String(process.env.WHATSAPP_NUMBER || '').replace(/\D/g, ''),

  // Gmail details for enquiry emails are entered in the admin portal and
  // kept in the database, not here. Only the link used inside emails is set.
  mail: {
    adminUrl: (process.env.ADMIN_URL || '').replace(/\/$/, '')
  },

  storage: {
    // "local" saves to backend/uploads. "cloudinary" sends files to Cloudinary.
    provider: process.env.STORAGE_PROVIDER === 'cloudinary' ? 'cloudinary' : 'local',
    maxFileSizeMb: Number(process.env.UPLOAD_MAX_FILE_MB) || 8,
    maxFilesPerRequest: 10,
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
      apiKey: process.env.CLOUDINARY_API_KEY || '',
      apiSecret: process.env.CLOUDINARY_API_SECRET || '',
      folder: process.env.CLOUDINARY_FOLDER || 'premium-squares/properties'
    }
  }
};

// On Vercel the website and the API share one address, which the platform
// provides. Adding it here means FRONTEND_URL does not have to be set.
for (const host of [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL]) {
  const origin = host ? 'https://' + host : '';
  if (origin && !env.frontendUrls.includes(origin)) env.frontendUrls.push(origin);
}
if (process.env.VERCEL && !process.env.FRONTEND_URL) {
  env.frontendUrls = env.frontendUrls.filter((origin) => !origin.startsWith('http://localhost'));
}

if (!env.publicApiUrl) env.publicApiUrl = 'http://localhost:' + env.port;
if (!env.mail.adminUrl) env.mail.adminUrl = env.frontendUrls[0] + '/admin';

/** Fails fast on configuration that would make the API unsafe or unusable. */
function assertConfig() {
  const missing = [];

  if (!env.jwtSecret) missing.push('JWT_SECRET');
  if (!env.mongoUri && !env.useMemoryDb) missing.push('MONGODB_URI (or USE_MEMORY_DB=true in development)');

  if (env.storage.provider === 'cloudinary') {
    const { cloudName, apiKey, apiSecret } = env.storage.cloudinary;
    if (!cloudName) missing.push('CLOUDINARY_CLOUD_NAME');
    if (!apiKey) missing.push('CLOUDINARY_API_KEY');
    if (!apiSecret) missing.push('CLOUDINARY_API_SECRET');
  }

  if (missing.length) {
    throw new Error('Missing required environment variables: ' + missing.join(', '));
  }
  if (env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long.');
  }
}

module.exports = { env, assertConfig };
