/**
 * Writes backend/.env.vercel: the settings the live site needs, taken from
 * your local backend/.env. Paste the file's contents into Vercel's
 * "Environment Variables" box when creating the project.
 *
 *   npm run vercel-env
 *
 * The file contains secrets. It is ignored by Git; delete it once the
 * values are in Vercel. Nothing is printed except the names.
 */
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const source = path.join(__dirname, '..', '..', '.env');
const target = path.join(__dirname, '..', '..', '.env.vercel');

const COPIED = [
  'MONGODB_URI',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'WHATSAPP_NUMBER',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'CLOUDINARY_FOLDER'
];
// The same on every deployment, whatever the local file says.
const FIXED = { STORAGE_PROVIDER: 'cloudinary', UPLOAD_MAX_FILE_MB: '4' };

if (!fs.existsSync(source)) {
  console.error('backend/.env was not found.');
  process.exit(1);
}

const local = dotenv.parse(fs.readFileSync(source));
const values = { ...FIXED };
const missing = [];
for (const name of COPIED) {
  if (local[name]) values[name] = local[name];
  else missing.push(name);
}

const quote = (value) => '"' + String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
fs.writeFileSync(target, Object.entries(values).map(([name, value]) => name + '=' + quote(value)).join('\n') + '\n', { mode: 0o600 });

console.log('Wrote backend/.env.vercel with: ' + Object.keys(values).join(', '));
if (missing.length) console.log('Not set in backend/.env, add these in Vercel by hand: ' + missing.join(', '));
