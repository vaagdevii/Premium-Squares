const crypto = require('crypto');
const { env } = require('../../config/env');
const AppError = require('../../utils/AppError');
const { inspectImage } = require('./imageFile');

// Large photos on a slow connection need longer than the library's default.
const UPLOAD_TIMEOUT_MS = 120000;

const PREFIX = 'cloudinary:';

let client = null;

function getClient() {
  if (client) return client;
  const { v2: cloudinary } = require('cloudinary');
  const { cloudName, apiKey, apiSecret } = env.storage.cloudinary;
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
  client = cloudinary;
  return client;
}

/**
 * Cloudinary reports failures as plain objects. They are turned into an
 * error a person can act on; the original detail goes to the server log.
 */
function toError(cause) {
  const detail = (cause && (cause.message || cause.code)) || 'unknown error';
  console.error('[storage] Cloudinary upload failed: ' + detail);

  const status = cause && cause.http_code;
  if (status === 401 || status === 403) {
    return new AppError('Photo storage rejected the request. Check the Cloudinary keys in the server settings.', 502, 'STORAGE_REJECTED');
  }
  if (status === 499 || (cause && cause.name === 'TimeoutError')) {
    return new AppError('The upload took too long. Check your connection and try again with fewer or smaller photos.', 504, 'STORAGE_TIMEOUT');
  }
  return new AppError('The photo could not be uploaded just now. Please try again.', 502, 'STORAGE_UNAVAILABLE');
}

/**
 * Property photos go to CLOUDINARY_FOLDER. Site images (founder, partner
 * logos) go to a "site" folder beside it, so the two are never mixed.
 */
function folderFor(area) {
  const base = env.storage.cloudinary.folder;
  if (area !== 'site') return base;
  const parent = base.includes('/') ? base.slice(0, base.lastIndexOf('/')) : base;
  return parent + '/site';
}

/** Sends images to Cloudinary, which also resizes and optimises them on delivery. */
function save(file, area) {
  inspectImage(file.buffer);

  const folder = folderFor(area);

  return new Promise((resolve, reject) => {
    const stream = getClient().uploader.upload_stream(
      {
        // The identifier is built here, folder included, rather than left to
        // Cloudinary. Accounts differ in how they treat folders: on newer
        // ones the folder is only a label and is not part of the identifier.
        // remove() relies on the identifier starting with the folder, so it
        // is set explicitly and behaves the same on every account.
        public_id: folder + '/' + crypto.randomBytes(16).toString('hex'),
        // Where the photo appears in the Media Library on newer accounts.
        asset_folder: folder,
        resource_type: 'image',
        overwrite: false,
        timeout: UPLOAD_TIMEOUT_MS
      },
      (error, result) => {
        if (error || !result) return reject(toError(error));
        resolve({ url: result.secure_url, publicId: PREFIX + result.public_id });
      }
    );
    // A dropped connection can surface as an event on the stream instead of
    // through the callback. Without a listener Node treats that as fatal
    // and the whole server stops.
    stream.on('error', (error) => reject(toError(error)));
    stream.end(file.buffer);
  });
}

async function remove(publicId) {
  const id = publicId.slice(PREFIX.length);
  // Only files inside this project's folders may be deleted.
  const owned = ['properties', 'site'].some((area) => id.startsWith(folderFor(area) + '/'));
  if (!owned) return false;

  const result = await getClient().uploader.destroy(id, { resource_type: 'image', invalidate: true });
  return result && result.result === 'ok';
}

module.exports = { name: 'cloudinary', prefix: PREFIX, save, remove };
