const SiteContent = require('../models/SiteContent');
const { env } = require('../config/env');
const { removeImages } = require('./storage');

const KEY = 'main';

/** The single site content document, created on first use. */
async function load() {
  return SiteContent.findOneAndUpdate({ key: KEY }, { $setOnInsert: { key: KEY } }, { new: true, upsert: true });
}

/** What the public website may see. */
function present(content) {
  return {
    founder: {
      name: content.founder.name,
      role: content.founder.role,
      message: content.founder.message,
      photo: { url: content.founder.photo.url, publicId: content.founder.photo.publicId }
    },
    partners: content.partners.map((partner) => ({
      name: partner.name,
      website: partner.website,
      logo: { url: partner.logo.url, publicId: partner.logo.publicId }
    })),
    // Public configuration the website needs. Set in the server settings.
    whatsappNumber: env.whatsappNumber
  };
}

async function get() {
  return present(await load());
}

async function updateFounder(input) {
  const content = await load();
  const previous = content.founder.photo.publicId;

  content.founder = input;
  await content.save();

  // A replaced or removed photo is deleted from storage.
  if (previous && previous !== input.photo.publicId) await removeImages([previous]);
  return present(content);
}

async function updatePartners(partners) {
  const content = await load();
  const previous = content.partners.map((partner) => partner.logo.publicId);

  content.partners = partners;
  await content.save();

  const kept = new Set(partners.map((partner) => partner.logo.publicId));
  await removeImages(previous.filter((publicId) => publicId && !kept.has(publicId)));
  return present(content);
}

module.exports = { get, updateFounder, updatePartners };
