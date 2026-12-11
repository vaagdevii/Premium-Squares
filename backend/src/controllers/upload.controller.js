const AppError = require('../utils/AppError');
const { AREAS, saveImage, removeImage } = require('../services/storage');
const { sendSuccess } = require('../utils/apiResponse');

async function uploadImages(req, res) {
  const files = req.files || [];
  if (!files.length) throw new AppError('Choose at least one image to upload.', 400, 'NO_FILES');

  // ?area=site is used for the founder photo and partner logos.
  const area = AREAS.includes(req.query.area) ? req.query.area : 'properties';

  const saved = [];
  try {
    for (const file of files) {
      // One at a time keeps memory and provider load predictable.
      // eslint-disable-next-line no-await-in-loop
      saved.push(await saveImage(file, area));
    }
  } catch (err) {
    // Do not leave half of a failed batch behind.
    await Promise.all(saved.map((image) => removeImage(image.publicId)));
    throw err;
  }

  return sendSuccess(res, {
    status: 201,
    message: saved.length === 1 ? 'Image uploaded' : saved.length + ' images uploaded',
    data: { images: saved.map((image) => ({ ...image, alt: '' })) }
  });
}

module.exports = { uploadImages };
