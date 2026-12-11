const crypto = require('crypto');
const AppError = require('../../utils/AppError');

const TYPES = [
  { mime: 'image/jpeg', extension: 'jpg', matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    mime: 'image/png',
    extension: 'png',
    matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  },
  {
    mime: 'image/webp',
    extension: 'webp',
    matches: (b) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP'
  },
  {
    mime: 'image/avif',
    extension: 'avif',
    matches: (b) => b.subarray(4, 8).toString('ascii') === 'ftyp' && /avif|avis/.test(b.subarray(8, 32).toString('ascii'))
  }
];

const ALLOWED_MIME_TYPES = TYPES.map((type) => type.mime);

/**
 * Confirms the file really is an image of an allowed kind by reading its
 * first bytes. The name and the type reported by the browser are not
 * trusted, since both are chosen by the sender.
 */
function inspectImage(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 32) {
    throw new AppError('The file is empty or not an image.', 400, 'UPLOAD_REJECTED');
  }
  const type = TYPES.find((candidate) => candidate.matches(buffer));
  if (!type) {
    throw new AppError('Only JPG, PNG, WebP and AVIF images can be uploaded.', 400, 'UPLOAD_REJECTED');
  }
  return type;
}

function randomName(extension) {
  return crypto.randomBytes(16).toString('hex') + '.' + extension;
}

module.exports = { inspectImage, randomName, ALLOWED_MIME_TYPES };
