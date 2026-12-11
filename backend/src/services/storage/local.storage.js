const fs = require('fs/promises');
const path = require('path');
const { env } = require('../../config/env');
const { inspectImage, randomName } = require('./imageFile');

const PREFIX = 'local:';
const UPLOAD_ROOT = path.join(__dirname, '..', '..', '..', 'uploads');

/** Saves images to backend/uploads. Intended for development. */
async function save(file, area) {
  const type = inspectImage(file.buffer);
  const name = randomName(type.extension);

  const directory = path.join(UPLOAD_ROOT, area);
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, name), file.buffer, { flag: 'wx' });

  return {
    url: env.publicApiUrl + '/uploads/' + area + '/' + name,
    publicId: PREFIX + area + '/' + name
  };
}

async function remove(publicId) {
  const relative = publicId.slice(PREFIX.length);
  // Generated names are hex plus an extension; anything else is refused so
  // a crafted identifier can never reach outside the uploads folder.
  if (!/^(properties|site)\/[a-f0-9]{32}\.(jpg|png|webp|avif)$/.test(relative)) return false;

  try {
    await fs.unlink(path.join(UPLOAD_ROOT, relative));
    return true;
  } catch (err) {
    if (err.code === 'ENOENT') return false;
    throw err;
  }
}

module.exports = { name: 'local', prefix: PREFIX, save, remove, UPLOAD_ROOT };
