const propertyService = require('../services/property.service');
const { sendSuccess } = require('../utils/apiResponse');

async function list(req, res) {
  return sendSuccess(res, { data: await propertyService.list(req.valid.query) });
}

async function featured(req, res) {
  return sendSuccess(res, { data: { items: await propertyService.featured() } });
}

async function locations(req, res) {
  return sendSuccess(res, { data: { items: await propertyService.locations() } });
}

async function getBySlug(req, res) {
  return sendSuccess(res, { data: { property: await propertyService.getBySlug(req.valid.params.slug) } });
}

async function similar(req, res) {
  return sendSuccess(res, { data: { items: await propertyService.similar(req.valid.params.slug) } });
}

async function getById(req, res) {
  return sendSuccess(res, { data: { property: await propertyService.getById(req.valid.params.id) } });
}

async function create(req, res) {
  const property = await propertyService.create(req.valid.body);
  return sendSuccess(res, { status: 201, message: 'Property added', data: { property } });
}

async function update(req, res) {
  const property = await propertyService.update(req.valid.params.id, req.valid.body);
  return sendSuccess(res, { message: 'Property updated', data: { property } });
}

async function remove(req, res) {
  await propertyService.remove(req.valid.params.id);
  return sendSuccess(res, { message: 'Property deleted' });
}

async function reorderFeatured(req, res) {
  const items = await propertyService.reorderFeatured(req.valid.body.ids);
  return sendSuccess(res, { message: 'Featured order saved', data: { items } });
}

module.exports = { list, featured, locations, getBySlug, similar, getById, create, update, remove, reorderFeatured };
