function slugify(text) {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

/**
 * Returns a slug no other property uses, adding -2, -3 … when needed.
 * `excludeId` lets a property keep its own slug when it is edited.
 */
async function uniqueSlug(Model, text, excludeId = null) {
  const base = slugify(text) || 'property';
  let candidate = base;
  let suffix = 2;

  // eslint-disable-next-line no-await-in-loop
  while (await Model.exists({ slug: candidate, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    candidate = base + '-' + suffix;
    suffix += 1;
  }
  return candidate;
}

module.exports = { slugify, uniqueSlug };
