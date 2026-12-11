/**
 * Development seed.
 *
 *   npm run seed              create or update the admin, add sample properties
 *   npm run seed -- --admin   create or update the admin only
 *   npm run seed -- --reset   remove existing SAMPLE properties first
 *
 * The admin's details come from SEED_ADMIN_* in backend/.env. Nothing is
 * hardcoded. Running the script again with a new SEED_ADMIN_PASSWORD resets
 * the password.
 *
 * Sample properties are flagged `isSample` and shown as "Sample listing" on
 * the site. Real properties are never touched by this script.
 */
const { env, assertConfig } = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/db');
const Admin = require('../models/Admin');
const Property = require('../models/Property');
const { hashPassword, assertStrongPassword } = require('../services/auth.service');
const { uniqueSlug } = require('../utils/slug');

const args = new Set(process.argv.slice(2));

const DESCRIPTION =
  'This is a sample listing used to demonstrate the website. The details shown are placeholders and do not describe a real property.';

const SAMPLES = [
  { name: 'Courtyard Villa', location: 'Sample Locality A', price: 32500000, propertyType: 'Villa', status: 'Available', bedrooms: 4, bathrooms: 4, area: 3200, featured: true },
  { name: 'Skyline Residence', location: 'Sample Locality B', price: 18500000, propertyType: 'Apartment', status: 'Available', bedrooms: 3, bathrooms: 3, area: 2150, featured: true },
  { name: 'Garden Apartment', location: 'Sample Locality C', price: 9800000, propertyType: 'Apartment', status: 'Under Construction', bedrooms: 2, bathrooms: 2, area: 1320, featured: true },
  { name: 'Lakeside Plot', location: 'Sample Locality D', price: 14000000, propertyType: 'Plot', status: 'Available', bedrooms: null, bathrooms: null, area: 2400, featured: true },
  { name: 'Corner Office Suite', location: 'Sample Locality A', price: 27000000, propertyType: 'Commercial', status: 'Available', bedrooms: null, bathrooms: 2, area: 1850, featured: true },
  { name: 'Terrace Home', location: 'Sample Locality B', price: 21500000, propertyType: 'Villa', status: 'Available', bedrooms: 3, bathrooms: 3, area: 2600, featured: true },
  { name: 'Park View Apartment', location: 'Sample Locality C', price: 12400000, propertyType: 'Apartment', status: 'Available', bedrooms: 3, bathrooms: 2, area: 1680, featured: false },
  { name: 'Studio Loft', location: 'Sample Locality A', price: 6200000, propertyType: 'Apartment', status: 'Sold', bedrooms: 1, bathrooms: 1, area: 720, featured: false },
  { name: 'Hillside Villa', location: 'Sample Locality D', price: 41000000, propertyType: 'Villa', status: 'Under Construction', bedrooms: 5, bathrooms: 5, area: 4300, featured: false },
  { name: 'Avenue Plot', location: 'Sample Locality B', price: 8600000, propertyType: 'Plot', status: 'Available', bedrooms: null, bathrooms: null, area: 1500, featured: false },
  { name: 'High Street Retail Space', location: 'Sample Locality C', price: 19800000, propertyType: 'Commercial', status: 'Available', bedrooms: null, bathrooms: 1, area: 1100, featured: false },
  { name: 'Riverside Residence', location: 'Sample Locality D', price: 24800000, propertyType: 'Apartment', status: 'Available', bedrooms: 4, bathrooms: 4, area: 2850, featured: false }
];

const AMENITIES = ['Parking', 'Power backup', 'Security', 'Landscaped garden'];
const FEATURES = ['Natural light', 'Cross ventilation'];

async function seedAdmin() {
  const name = (process.env.SEED_ADMIN_NAME || '').trim();
  const email = (process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || '';

  if (!name || !email || !password) {
    throw new Error('Set SEED_ADMIN_NAME, SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in backend/.env first.');
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('SEED_ADMIN_EMAIL is not a valid email address.');
  assertStrongPassword(password);

  const passwordHash = await hashPassword(password);
  const existing = await Admin.findOne({ email });

  if (existing) {
    existing.name = name;
    existing.passwordHash = passwordHash;
    await existing.save();
    console.log('[seed] Admin updated and password reset: ' + email);
  } else {
    await Admin.create({ name, email, passwordHash, role: 'admin' });
    console.log('[seed] Admin created: ' + email);
  }
}

async function seedProperties() {
  if (args.has('--reset')) {
    const removed = await Property.deleteMany({ isSample: true });
    console.log('[seed] Removed ' + removed.deletedCount + ' sample properties');
  }

  let added = 0;
  let featuredOrder = 0;

  for (const [index, sample] of SAMPLES.entries()) {
    // eslint-disable-next-line no-await-in-loop
    if (await Property.exists({ name: sample.name, isSample: true })) continue;

    // Placeholder photos served by the frontend from public/images/properties.
    const image = '/images/properties/property-' + ((index % 6) + 1) + '.jpg';

    // eslint-disable-next-line no-await-in-loop
    await Property.create({
      ...sample,
      // eslint-disable-next-line no-await-in-loop
      slug: await uniqueSlug(Property, 'sample ' + sample.name),
      city: 'Hyderabad',
      state: 'Telangana',
      description: DESCRIPTION,
      amenities: AMENITIES,
      features: FEATURES,
      images: [{ url: image, publicId: '', alt: sample.name + ' (sample image)' }],
      coverImage: image,
      mapUrl: '',
      featuredOrder: sample.featured ? featuredOrder++ : 0,
      isSample: true,
      // Spread the dates so "newest first" has a stable, visible order.
      createdAt: new Date(Date.now() - index * 86400000)
    });
    added += 1;
  }

  console.log('[seed] Sample properties added: ' + added + ' (already present: ' + (SAMPLES.length - added) + ')');
}

async function run() {
  if (env.isProduction) throw new Error('The seed script does not run in production.');
  assertConfig();
  await connectDatabase();

  await seedAdmin();
  if (!args.has('--admin')) await seedProperties();
}

run()
  .then(() => disconnectDatabase())
  .then(() => {
    console.log('[seed] Done');
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[seed] Failed: ' + err.message);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });
