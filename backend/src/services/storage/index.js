const { env } = require('../../config/env');
const local = require('./local.storage');
const cloudinary = require('./cloudinary.storage');

/**
 * Image storage.
 *
 * A provider implements:
 *   save({ buffer }, area)  -> { url, publicId }
 *   remove(publicId)  -> boolean
 *
 * To add another provider, create a file with those two functions and a
 * unique `prefix`, then list it below. Nothing else in the app changes.
 */
const providers = [local, cloudinary];

const active = providers.find((provider) => provider.name === env.storage.provider) || local;

const AREAS = ['properties', 'site'];

/** `area` keeps property photos and site images in separate folders. */
function saveImage(file, area = 'properties') {
  return active.save(file, AREAS.includes(area) ? area : 'properties');
}

/**
 * Deletes a stored image. The identifier carries its provider, so images
 * uploaded before a provider change can still be removed. Failures are
 * logged rather than thrown: a missing file must never block saving or
 * deleting a property.
 */
async function removeImage(publicId) {
  if (!publicId) return false;
  const provider = providers.find((candidate) => publicId.startsWith(candidate.prefix));
  if (!provider) return false;

  try {
    return await provider.remove(publicId);
  } catch (err) {
    console.error('[storage] Could not remove image:', err.message);
    return false;
  }
}

async function removeImages(publicIds) {
  await Promise.all([...new Set(publicIds)].filter(Boolean).map(removeImage));
}

module.exports = { AREAS, saveImage, removeImage, removeImages, activeProvider: active.name, LOCAL_UPLOAD_ROOT: local.UPLOAD_ROOT };
