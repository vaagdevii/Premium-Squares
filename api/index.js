/**
 * Entry point for the API on Vercel. Every /api/* request is sent here
 * (see vercel.json) and handled by the same Express app that runs locally
 * with "npm run dev" in backend/.
 *
 * A function instance serves many requests, so the database connection is
 * opened once and reused.
 */
const { assertConfig } = require('../backend/src/config/env');
const { connectDatabase } = require('../backend/src/config/db');
const app = require('../backend/src/app');

let ready = null;

function prepare() {
  ready ??= (async () => {
    assertConfig();
    await connectDatabase();
  })().catch((err) => {
    // Try again on the next request instead of staying broken.
    ready = null;
    throw err;
  });
  return ready;
}

module.exports = async function handler(req, res) {
  try {
    await prepare();
  } catch (err) {
    console.error('[api] Could not start: ' + err.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, message: 'The service is starting. Please try again in a moment.', error: 'UNAVAILABLE' }));
    return;
  }
  return app(req, res);
};
