const AnalyticsEvent = require('../models/AnalyticsEvent');
const Enquiry = require('../models/Enquiry');
const Property = require('../models/Property');

const RECENT_ENQUIRIES = 6;
const PERFORMANCE_ROWS = 10;

async function track(input) {
  let propertyId = null;
  if (input.propertyId && (await Property.exists({ _id: input.propertyId }))) {
    propertyId = input.propertyId;
  }

  await AnalyticsEvent.create({
    eventType: input.eventType,
    page: input.page,
    propertyId,
    sessionId: input.sessionId || ''
  });
}

function countBy(field, match) {
  return [{ $match: match }, { $group: { _id: '$' + field, count: { $sum: 1 } } }];
}

/** Views and enquiries for each property, most viewed first. */
async function propertyPerformance() {
  const [views, enquiries] = await Promise.all([
    AnalyticsEvent.aggregate(countBy('propertyId', { eventType: 'property_view', propertyId: { $ne: null } })),
    Enquiry.aggregate(countBy('propertyId', { propertyId: { $ne: null } }))
  ]);

  const rows = new Map();
  const row = (id) => {
    const key = String(id);
    if (!rows.has(key)) rows.set(key, { propertyId: key, views: 0, enquiries: 0 });
    return rows.get(key);
  };
  views.forEach((item) => (row(item._id).views = item.count));
  enquiries.forEach((item) => (row(item._id).enquiries = item.count));

  const top = [...rows.values()]
    .sort((a, b) => b.views - a.views || b.enquiries - a.enquiries)
    .slice(0, PERFORMANCE_ROWS);

  const properties = await Property.find({ _id: { $in: top.map((item) => item.propertyId) } }).select('name slug');
  const byId = new Map(properties.map((property) => [String(property._id), property]));

  // Rows for deleted properties are dropped rather than shown without a name.
  return top
    .filter((item) => byId.has(item.propertyId))
    .map((item) => ({ ...item, name: byId.get(item.propertyId).name, slug: byId.get(item.propertyId).slug }));
}

async function dashboard() {
  const [visits, propertyViews, enquiries, newEnquiries, properties, featured, recentEnquiries, performance] =
    await Promise.all([
      AnalyticsEvent.countDocuments({ eventType: 'page_view' }),
      AnalyticsEvent.countDocuments({ eventType: 'property_view' }),
      Enquiry.countDocuments({}),
      Enquiry.countDocuments({ status: 'new' }),
      Property.countDocuments({}),
      Property.countDocuments({ featured: true }),
      Enquiry.find({}).sort({ createdAt: -1 }).limit(RECENT_ENQUIRIES),
      propertyPerformance()
    ]);

  return {
    totals: { visits, propertyViews, enquiries, newEnquiries, properties, featured },
    recentEnquiries,
    propertyPerformance: performance
  };
}

module.exports = { track, dashboard };
