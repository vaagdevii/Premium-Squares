/** Values shared by models, validators and services. */

const PROPERTY_TYPES = ['Apartment', 'Villa', 'Plot', 'Commercial'];
const PROPERTY_STATUSES = ['Available', 'Under Construction', 'Sold'];
const PROPERTY_SORTS = ['newest', 'price-asc', 'price-desc'];

const ENQUIRY_STATUSES = ['new', 'contacted', 'closed'];

const ANALYTICS_EVENTS = ['page_view', 'property_view', 'enquiry_submitted'];

const ADMIN_ROLES = ['admin'];

const PAGE_SIZE_DEFAULT = 9;
const PAGE_SIZE_MAX = 48;

const MAX_FEATURED = 12;

module.exports = {
  PROPERTY_TYPES,
  PROPERTY_STATUSES,
  PROPERTY_SORTS,
  ENQUIRY_STATUSES,
  ANALYTICS_EVENTS,
  ADMIN_ROLES,
  PAGE_SIZE_DEFAULT,
  PAGE_SIZE_MAX,
  MAX_FEATURED
};
