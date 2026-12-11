/**
 * End-to-end API tests. They run against a throwaway in-memory MongoDB and
 * a random admin password, so they need no configuration and touch no real
 * data.
 *
 *   npm test
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';
process.env.USE_MEMORY_DB = 'true';
process.env.MONGODB_URI = '';
process.env.STORAGE_PROVIDER = 'local';
process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
process.env.FRONTEND_URL = 'http://localhost:4200';
process.env.WHATSAPP_NUMBER = '+91 98765 43210';

const { connectDatabase, disconnectDatabase } = require('../src/config/db');
const app = require('../src/app');
const Admin = require('../src/models/Admin');
const { hashPassword } = require('../src/services/auth.service');
const { LOCAL_UPLOAD_ROOT } = require('../src/services/storage');
const Enquiry = require('../src/models/Enquiry');
const MailSettings = require('../src/models/MailSettings');
const { buildEnquiryEmail } = require('../src/services/mail.service');

const ADMIN_EMAIL = 'admin@example.test';
const ADMIN_PASSWORD = 'T' + crypto.randomBytes(12).toString('hex') + '9a';

// The smallest valid PNG: a single transparent pixel.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
);

let server;
let base;
let cookie = '';

async function call(method, url, { body, auth = false, csrf = true, headers = {}, form } = {}) {
  const requestHeaders = { ...headers };
  if (auth) requestHeaders.cookie = cookie;
  if (auth && csrf) requestHeaders['x-requested-with'] = 'XMLHttpRequest';
  if (body !== undefined) requestHeaders['content-type'] = 'application/json';

  const response = await fetch(base + url, {
    method,
    headers: requestHeaders,
    body: form || (body !== undefined ? JSON.stringify(body) : undefined)
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  return { status: response.status, json, headers: response.headers };
}

function propertyInput(overrides = {}) {
  return {
    name: 'Test Villa',
    location: 'Test Locality',
    city: 'Hyderabad',
    state: 'Telangana',
    price: 25000000,
    propertyType: 'Villa',
    status: 'Available',
    description: 'A test property used by the automated test suite.',
    bedrooms: 4,
    bathrooms: 3,
    area: 2800,
    amenities: ['Parking', 'Parking', 'Garden'],
    features: [],
    images: [],
    coverImage: '',
    mapUrl: 'https://maps.google.com/?q=17.44,78.38',
    featured: false,
    ...overrides
  };
}

before(async () => {
  await connectDatabase();
  await Admin.create({ name: 'Test Admin', email: ADMIN_EMAIL, passwordHash: await hashPassword(ADMIN_PASSWORD) });
  server = app.listen(0);
  base = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await disconnectDatabase();
});

test('health reports a connected database', async () => {
  const res = await call('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.json.data.database, 'connected');
});

test('unknown routes answer 404 in the standard shape', async () => {
  const res = await call('GET', '/api/nothing-here');
  assert.equal(res.status, 404);
  assert.deepEqual(Object.keys(res.json).sort(), ['error', 'message', 'success']);
});

test('admin routes refuse anonymous requests', async () => {
  for (const [method, url] of [
    ['POST', '/api/properties'],
    ['PUT', '/api/properties/000000000000000000000000'],
    ['DELETE', '/api/properties/000000000000000000000000'],
    ['GET', '/api/enquiries'],
    ['GET', '/api/analytics/dashboard'],
    ['POST', '/api/uploads/images'],
    ['GET', '/api/auth/me']
  ]) {
    const res = await call(method, url, { body: method === 'GET' ? undefined : {} });
    assert.equal(res.status, 401, method + ' ' + url);
  }
});

test('login rejects a wrong password and an unknown email identically', async () => {
  const wrong = await call('POST', '/api/auth/login', { body: { email: ADMIN_EMAIL, password: 'Wrong-password-1' } });
  const unknown = await call('POST', '/api/auth/login', { body: { email: 'nobody@example.test', password: 'Wrong-password-1' } });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.json.message, unknown.json.message);
});

test('login sets an httpOnly cookie and never returns the hash or token', async () => {
  const res = await call('POST', '/api/auth/login', { body: { email: ADMIN_EMAIL.toUpperCase(), password: ADMIN_PASSWORD } });
  assert.equal(res.status, 200);

  const setCookie = res.headers.get('set-cookie');
  assert.match(setCookie, /^ps_admin=/);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  cookie = setCookie.split(';')[0];

  const text = JSON.stringify(res.json);
  assert.ok(!text.includes('passwordHash'));
  assert.ok(!text.includes(cookie.split('=')[1]));
  assert.equal(res.json.data.admin.email, ADMIN_EMAIL);
});

test('a tampered token is refused', async () => {
  const saved = cookie;
  cookie = saved.slice(0, -3) + 'abc';
  const res = await call('GET', '/api/auth/me', { auth: true });
  cookie = saved;
  assert.equal(res.status, 401);
});

test('cookie-authenticated writes need the anti-forgery header', async () => {
  const res = await call('POST', '/api/properties', { auth: true, csrf: false, body: propertyInput() });
  assert.equal(res.status, 403);
  assert.equal(res.json.error, 'CSRF_CHECK_FAILED');
});

test('property validation reports each bad field', async () => {
  const res = await call('POST', '/api/properties', {
    auth: true,
    body: propertyInput({ name: '', price: -5, propertyType: 'Castle', mapUrl: 'javascript:alert(1)', slug: 'chosen-by-client' })
  });
  assert.equal(res.status, 422);
  const fields = res.json.details.map((detail) => detail.field);
  for (const field of ['name', 'price', 'propertyType', 'mapUrl']) assert.ok(fields.includes(field), field);
});

let created;

test('an admin can create a property; the slug is generated and unique', async () => {
  const first = await call('POST', '/api/properties', { auth: true, body: propertyInput() });
  assert.equal(first.status, 201);
  created = first.json.data.property;
  assert.equal(created.slug, 'test-villa');
  assert.deepEqual(created.amenities, ['Parking', 'Garden']);
  assert.equal(created.isSample, false);

  const second = await call('POST', '/api/properties', { auth: true, body: propertyInput({ price: 9000000, bedrooms: 2, propertyType: 'Apartment' }) });
  assert.equal(second.json.data.property.slug, 'test-villa-2');
});

test('the public list filters, sorts and paginates', async () => {
  const all = await call('GET', '/api/properties');
  assert.equal(all.json.data.total, 2);
  assert.ok(!('description' in all.json.data.items[0]), 'list items are summaries');

  const villas = await call('GET', '/api/properties?type=Villa');
  assert.equal(villas.json.data.total, 1);

  const band = await call('GET', '/api/properties?minPrice=20000000&maxPrice=30000000');
  assert.deepEqual(band.json.data.items.map((item) => item.slug), ['test-villa']);

  const beds = await call('GET', '/api/properties?bedsMin=4');
  assert.equal(beds.json.data.total, 1);

  const sorted = await call('GET', '/api/properties?sort=price-asc&limit=1&page=2');
  assert.equal(sorted.json.data.items[0].slug, 'test-villa');
  assert.equal(sorted.json.data.totalPages, 2);

  const search = await call('GET', '/api/properties?q=' + encodeURIComponent('villa test'));
  assert.equal(search.json.data.total, 2);
});

test('search text is treated literally, not as a pattern or a query', async () => {
  const regex = await call('GET', '/api/properties?q=' + encodeURIComponent('.*'));
  assert.equal(regex.status, 200);
  assert.equal(regex.json.data.total, 0);

  // A query operator smuggled into a parameter name never reaches the
  // database: it is not a known parameter, so it is dropped.
  const operator = await call('GET', '/api/properties?location[$ne]=x&price[$gt]=0');
  assert.equal(operator.status, 200);
  assert.equal(operator.json.data.total, 2);

  const badType = await call('GET', '/api/properties?type=Castle');
  assert.equal(badType.status, 422);
});

test('a property is readable by slug, with similar properties', async () => {
  const res = await call('GET', '/api/properties/test-villa');
  assert.equal(res.status, 200);
  assert.equal(res.json.data.property.description.length > 0, true);

  const similar = await call('GET', '/api/properties/test-villa/similar');
  assert.deepEqual(similar.json.data.items.map((item) => item.slug), ['test-villa-2']);

  const missing = await call('GET', '/api/properties/does-not-exist');
  assert.equal(missing.status, 404);
});

let uploaded;

test('only real images can be uploaded', async () => {
  const fake = new FormData();
  fake.append('images', new Blob([Buffer.from('<script>alert(1)</script>'.repeat(4))], { type: 'image/png' }), 'fake.png');
  const rejected = await call('POST', '/api/uploads/images', { auth: true, form: fake });
  assert.equal(rejected.status, 400);

  const wrongType = new FormData();
  wrongType.append('images', new Blob([PNG], { type: 'application/x-msdownload' }), 'photo.exe');
  assert.equal((await call('POST', '/api/uploads/images', { auth: true, form: wrongType })).status, 400);

  const form = new FormData();
  form.append('images', new Blob([PNG], { type: 'image/png' }), '../../evil name.png');
  const res = await call('POST', '/api/uploads/images', { auth: true, form });
  assert.equal(res.status, 201);

  [uploaded] = res.json.data.images;
  assert.match(uploaded.publicId, /^local:properties\/[a-f0-9]{32}\.png$/);
  assert.ok(!uploaded.url.includes('evil'), 'the original file name is not used');

  // The stored address uses PUBLIC_API_URL; the test server is on another port.
  const served = await fetch(base + new URL(uploaded.url).pathname);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'image/png');
  assert.equal(served.headers.get('cross-origin-resource-policy'), 'cross-origin');
});

function fileFor(image) {
  return path.join(LOCAL_UPLOAD_ROOT, image.publicId.replace('local:', ''));
}

test('images attach to a property, and removing one deletes the file', async () => {
  const attach = await call('PUT', '/api/properties/' + created.id, {
    auth: true,
    body: { images: [uploaded], coverImage: 'https://example.com/not-one-of-ours.jpg' }
  });
  assert.equal(attach.status, 200);
  assert.equal(attach.json.data.property.coverImage, uploaded.url, 'cover falls back to an owned image');
  assert.equal(attach.json.data.property.slug, 'test-villa');
  assert.ok(fs.existsSync(fileFor(uploaded)));

  const detach = await call('PUT', '/api/properties/' + created.id, { auth: true, body: { images: [] } });
  assert.equal(detach.json.data.property.coverImage, '');
  assert.ok(!fs.existsSync(fileFor(uploaded)), 'the stored file is removed');
});

test('featured properties can be set and reordered', async () => {
  const list = await call('GET', '/api/properties?sort=price-asc');
  const [cheap, dear] = list.json.data.items;

  await call('PUT', '/api/properties/' + dear.id, { auth: true, body: { featured: true } });
  await call('PUT', '/api/properties/' + cheap.id, { auth: true, body: { featured: true } });

  const before = await call('GET', '/api/properties/featured');
  assert.deepEqual(before.json.data.items.map((item) => item.id), [dear.id, cheap.id]);

  const reorder = await call('PUT', '/api/properties/featured/order', { auth: true, body: { ids: [cheap.id, dear.id] } });
  assert.equal(reorder.status, 200);

  const afterwards = await call('GET', '/api/properties/featured');
  assert.deepEqual(afterwards.json.data.items.map((item) => item.id), [cheap.id, dear.id]);
});

test('enquiries validate input, normalise the phone and ignore bots', async () => {
  const bad = await call('POST', '/api/enquiries', { body: { name: 'A', phone: '12345', email: 'nope' } });
  assert.equal(bad.status, 422);

  const bot = await call('POST', '/api/enquiries', { body: { name: 'Spam Bot', phone: '9876543210', website: 'http://spam.example' } });
  assert.equal(bot.status, 201);

  const good = await call('POST', '/api/enquiries', {
    body: { name: 'Asha Rao', phone: '+91 98765-43210', email: 'Asha@Example.com', propertyId: created.id, message: 'Please call me.' }
  });
  assert.equal(good.status, 201);
  assert.ok(!good.json.data || !good.json.data.enquiry, 'the public response carries no stored data');

  const list = await call('GET', '/api/enquiries', { auth: true });
  assert.equal(list.json.data.total, 1, 'the bot submission was not stored');
  const [enquiry] = list.json.data.items;
  assert.equal(enquiry.phone, '9876543210');
  assert.equal(enquiry.email, 'asha@example.com');
  assert.equal(enquiry.propertyName, 'Test Villa');
  assert.equal(enquiry.status, 'new');

  const updated = await call('PUT', '/api/enquiries/' + enquiry.id, { auth: true, body: { status: 'contacted' } });
  assert.equal(updated.json.data.enquiry.status, 'contacted');

  const invalid = await call('PUT', '/api/enquiries/' + enquiry.id, { auth: true, body: { status: 'won' } });
  assert.equal(invalid.status, 422);
});

test('analytics are recorded and summarised for the dashboard', async () => {
  await call('POST', '/api/analytics/track', { body: { eventType: 'page_view', page: '/?utm=x', sessionId: 'abcdefgh1234' } });
  await call('POST', '/api/analytics/track', { body: { eventType: 'property_view', page: '/properties/test-villa', propertyId: created.id } });
  const bad = await call('POST', '/api/analytics/track', { body: { eventType: 'mouse_move' } });
  assert.equal(bad.status, 422);

  const res = await call('GET', '/api/analytics/dashboard', { auth: true });
  assert.equal(res.status, 200);
  const { totals, recentEnquiries, propertyPerformance } = res.json.data;
  assert.equal(totals.visits, 1);
  assert.equal(totals.propertyViews, 1);
  assert.equal(totals.enquiries, 1);
  assert.equal(totals.properties, 2);
  assert.equal(totals.featured, 2);
  assert.equal(recentEnquiries.length, 1);
  assert.deepEqual(
    propertyPerformance.map((row) => [row.name, row.views, row.enquiries]),
    [['Test Villa', 1, 1]]
  );
});

test('deleting a property removes it and its images', async () => {
  const form = new FormData();
  form.append('images', new Blob([PNG], { type: 'image/png' }), 'a.png');
  const [image] = (await call('POST', '/api/uploads/images', { auth: true, form })).json.data.images;
  await call('PUT', '/api/properties/' + created.id, { auth: true, body: { images: [image] } });

  const res = await call('DELETE', '/api/properties/' + created.id, { auth: true });
  assert.equal(res.status, 200);
  assert.equal((await call('GET', '/api/properties/test-villa')).status, 404);
  assert.ok(!fs.existsSync(fileFor(image)));
});

test('browsers on other sites are not granted access', async () => {
  const allowed = await call('GET', '/api/properties', { headers: { origin: 'http://localhost:4200' } });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:4200');

  const other = await call('GET', '/api/properties', { headers: { origin: 'https://evil.example' } });
  assert.equal(other.headers.get('access-control-allow-origin'), null);
});

test('site content is public to read and admin-only to change', async () => {
  const initial = await call('GET', '/api/site');
  assert.equal(initial.status, 200);
  assert.deepEqual(initial.json.data.partners, []);
  assert.equal(initial.json.data.founder.name, '');
  assert.equal(initial.json.data.whatsappNumber, '919876543210');

  assert.equal((await call('PUT', '/api/site/founder', { body: { name: 'X' } })).status, 401);
  assert.equal((await call('PUT', '/api/site/partners', { body: { partners: [] } })).status, 401);
  assert.equal((await call('GET', '/api/site/mail')).status, 401);

  const bad = await call('PUT', '/api/site/partners', {
    auth: true,
    body: { partners: [{ name: '', website: 'javascript:alert(1)' }] }
  });
  assert.equal(bad.status, 422);
});

test('founder photo and partner logos are stored in the site area and cleaned up', async () => {
  const upload = async () => {
    const form = new FormData();
    form.append('images', new Blob([PNG], { type: 'image/png' }), 'logo.png');
    const res = await call('POST', '/api/uploads/images?area=site', { auth: true, form });
    assert.equal(res.status, 201);
    return res.json.data.images[0];
  };

  const photo = await upload();
  assert.match(photo.publicId, /^local:site\/[a-f0-9]{32}\.png$/);

  const founder = await call('PUT', '/api/site/founder', {
    auth: true,
    body: { name: 'Test Founder', role: 'Founder', message: 'Welcome.', photo: { url: photo.url, publicId: photo.publicId } }
  });
  assert.equal(founder.status, 200);
  assert.equal(founder.json.data.founder.name, 'Test Founder');

  const replacement = await upload();
  await call('PUT', '/api/site/founder', {
    auth: true,
    body: { name: 'Test Founder', role: 'Founder', message: 'Welcome.', photo: { url: replacement.url, publicId: replacement.publicId } }
  });
  assert.ok(!fs.existsSync(fileFor(photo)), 'the replaced photo is removed');
  assert.ok(fs.existsSync(fileFor(replacement)));

  const [logoA, logoB] = [await upload(), await upload()];
  const partners = await call('PUT', '/api/site/partners', {
    auth: true,
    body: {
      partners: [
        { name: 'Partner A', logo: { url: logoA.url, publicId: logoA.publicId }, website: 'https://a.example' },
        { name: 'Partner B', logo: { url: logoB.url, publicId: logoB.publicId } }
      ]
    }
  });
  assert.equal(partners.status, 200);

  const reordered = await call('PUT', '/api/site/partners', {
    auth: true,
    body: { partners: [{ name: 'Partner B', logo: { url: logoB.url, publicId: logoB.publicId } }] }
  });
  assert.deepEqual(reordered.json.data.partners.map((partner) => partner.name), ['Partner B']);
  assert.ok(!fs.existsSync(fileFor(logoA)), 'the removed partner logo is deleted');
  assert.ok(fs.existsSync(fileFor(logoB)));

  const site = await call('GET', '/api/site');
  assert.equal(site.json.data.partners.length, 1);

  // Leave nothing behind.
  await call('PUT', '/api/site/partners', { auth: true, body: { partners: [] } });
  await call('PUT', '/api/site/founder', { auth: true, body: { name: '', role: '', message: '' } });
  assert.ok(!fs.existsSync(fileFor(logoB)));
  assert.ok(!fs.existsSync(fileFor(replacement)));
});

test('Gmail details are saved from the admin portal and the app password is never exposed', async () => {
  const APP_PASSWORD = 'abcdefghijklmnop';

  const off = await call('GET', '/api/site/mail', { auth: true });
  assert.equal(off.json.data.enabled, false);

  assert.equal((await call('PUT', '/api/site/mail', { body: { gmailUser: 'sender@example.test' } })).status, 401);
  assert.equal((await call('DELETE', '/api/site/mail')).status, 401);

  // An address alone is not enough the first time.
  const noPassword = await call('PUT', '/api/site/mail', { auth: true, body: { gmailUser: 'sender@example.test' } });
  assert.equal(noPassword.status, 422);
  const badPassword = await call('PUT', '/api/site/mail', {
    auth: true,
    body: { gmailUser: 'sender@example.test', appPassword: 'too-short' }
  });
  assert.equal(badPassword.status, 422);

  // Google shows the password in four groups; the spaces are accepted.
  const saved = await call('PUT', '/api/site/mail', {
    auth: true,
    body: { gmailUser: 'Sender@Example.test', appPassword: 'abcd efgh ijkl mnop', inbox: ['inbox@example.test'] }
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.json.data.enabled, true);
  assert.equal(saved.json.data.gmailUser, 'sender@example.test');
  assert.ok(!JSON.stringify(saved.json).includes(APP_PASSWORD));

  // Stored encrypted, not as typed.
  const stored = await MailSettings.findOne({ key: 'main' }).select('+appPasswordEnc');
  assert.ok(stored.appPasswordEnc && !stored.appPasswordEnc.includes(APP_PASSWORD));

  // The inbox can be changed without typing the password again.
  const kept = await call('PUT', '/api/site/mail', {
    auth: true,
    body: { gmailUser: 'sender@example.test', inbox: ['inbox@example.test', 'second@example.test'] }
  });
  assert.equal(kept.status, 200);
  assert.equal(kept.json.data.enabled, true);

  // A different address needs its own password.
  const moved = await call('PUT', '/api/site/mail', { auth: true, body: { gmailUser: 'other@example.test' } });
  assert.equal(moved.status, 422);

  const cleared = await call('DELETE', '/api/site/mail', { auth: true });
  assert.equal(cleared.json.data.enabled, false);
  const test = await call('POST', '/api/site/mail/test', { auth: true });
  assert.equal(test.status, 409);
});

test('an enquiry is saved and emailed, and the outcome is recorded', async () => {
  await call('PUT', '/api/site/mail', {
    auth: true,
    body: { gmailUser: 'sender@example.test', appPassword: 'abcdefghijklmnop', inbox: ['inbox@example.test'] }
  });
  const status = await call('GET', '/api/site/mail', { auth: true });
  assert.equal(status.json.data.enabled, true);
  assert.deepEqual(status.json.data.inbox, ['inbox@example.test']);
  assert.ok(!JSON.stringify(status.json).toLowerCase().includes('password'));

  const before = await Enquiry.countDocuments({});
  const res = await call('POST', '/api/enquiries', {
    body: { name: 'Mail Check', phone: '9876543210', email: 'visitor@example.test', message: 'Hello' }
  });
  assert.equal(res.status, 201);
  assert.equal(await Enquiry.countDocuments({}), before + 1);

  // The email is sent after the response; give it a moment.
  let enquiry;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    enquiry = await Enquiry.findOne({ name: 'Mail Check' });
    if (enquiry.emailStatus !== 'pending') break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.equal(enquiry.emailStatus, 'sent');

  const test = await call('POST', '/api/site/mail/test', { auth: true });
  assert.equal(test.status, 200);
});

test('enquiry emails cannot be used to inject markup or headers', () => {
  const email = buildEnquiryEmail({
    name: 'Eve\r\nBcc: victim@example.test',
    phone: '9876543210',
    email: 'eve@example.test',
    propertyName: '<img src=x onerror=alert(1)>',
    locationPreference: '',
    message: '<script>alert(1)</script>',
    createdAt: new Date()
  });

  assert.ok(!/[\r\n]/.test(email.subject), 'the subject is a single line');
  assert.ok(!email.html.includes('<script>'));
  assert.ok(!email.html.includes('<img'));
  assert.ok(email.html.includes('&lt;script&gt;'));
});

test('logout clears the cookie', async () => {
  const res = await call('POST', '/api/auth/logout', { auth: true });
  assert.match(res.headers.get('set-cookie'), /ps_admin=;/);
});

test('first-time setup is refused once an admin exists', async () => {
  const status = await call('GET', '/api/auth/setup');
  assert.equal(status.json.data.needed, false);

  const res = await call('POST', '/api/auth/setup', {
    body: { name: 'Intruder', email: 'intruder@example.test', password: 'Intruder-pass-123' }
  });
  assert.equal(res.status, 409);
  assert.equal(await Admin.countDocuments({ email: 'intruder@example.test' }), 0);
});

test('an admin can change their password, which ends older sessions', async () => {
  const NEW_PASSWORD = 'N' + crypto.randomBytes(12).toString('hex') + '7b';
  const oldCookie = cookie;

  assert.equal(
    (await call('POST', '/api/auth/password', { body: { currentPassword: ADMIN_PASSWORD, newPassword: NEW_PASSWORD } })).status,
    401
  );
  const wrong = await call('POST', '/api/auth/password', {
    auth: true,
    body: { currentPassword: 'Wrong-password-1', newPassword: NEW_PASSWORD }
  });
  assert.equal(wrong.status, 400);
  const weak = await call('POST', '/api/auth/password', {
    auth: true,
    body: { currentPassword: ADMIN_PASSWORD, newPassword: 'short' }
  });
  assert.equal(weak.status, 422);

  // Token times are whole seconds; make sure the old session is clearly older.
  await new Promise((resolve) => setTimeout(resolve, 1100));
  const changed = await call('POST', '/api/auth/password', {
    auth: true,
    body: { currentPassword: ADMIN_PASSWORD, newPassword: NEW_PASSWORD }
  });
  assert.equal(changed.status, 200);
  const fresh = (changed.headers.get('set-cookie') || '').split(';')[0];
  assert.ok(fresh.startsWith('ps_admin='));

  // The old session no longer works; the new one does.
  cookie = oldCookie;
  assert.equal((await call('GET', '/api/auth/me', { auth: true })).status, 401);
  cookie = fresh;
  assert.equal((await call('GET', '/api/auth/me', { auth: true })).status, 200);

  const oldLogin = await call('POST', '/api/auth/login', { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  assert.equal(oldLogin.status, 401);
  const newLogin = await call('POST', '/api/auth/login', { body: { email: ADMIN_EMAIL, password: NEW_PASSWORD } });
  assert.equal(newLogin.status, 200);
});

test('first-time setup creates the admin when none exists, and only once', async () => {
  await Admin.deleteMany({});
  assert.equal((await call('GET', '/api/auth/setup')).json.data.needed, true);

  const weak = await call('POST', '/api/auth/setup', { body: { name: 'Owner', email: 'owner@example.test', password: 'weak' } });
  assert.equal(weak.status, 422);

  const created = await call('POST', '/api/auth/setup', {
    body: { name: 'Owner', email: 'Owner@Example.test', password: 'Owner-password-123' }
  });
  assert.equal(created.status, 201);
  assert.equal(created.json.data.admin.email, 'owner@example.test');
  assert.ok((created.headers.get('set-cookie') || '').startsWith('ps_admin='));
  assert.ok(!JSON.stringify(created.json).includes('passwordHash'));

  const again = await call('POST', '/api/auth/setup', {
    body: { name: 'Second', email: 'second@example.test', password: 'Second-password-123' }
  });
  assert.equal(again.status, 409);
  assert.equal(await Admin.countDocuments({}), 1);
});
