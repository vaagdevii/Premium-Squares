const { env, assertConfig } = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/db');
const { activeProvider } = require('./services/storage');

// A failure inside one request must not stop the server for everyone else.
// It is logged with its full detail so the cause can be found and fixed.
process.on('unhandledRejection', (reason) => {
  console.error('[api] Unhandled rejection (server kept running):', reason);
});

// After an uncaught exception the process may be in an unknown state, so it
// is logged prominently and stopped rather than left running half-broken.
process.on('uncaughtException', (err) => {
  console.error('\n[api] FATAL: uncaught exception. The server is stopping.');
  console.error(err);
  console.error('[api] Start it again with "npm run dev". If this repeats, the lines above show the cause.\n');
  process.exit(1);
});

async function start() {
  assertConfig();
  await connectDatabase();

  const app = require('./app');
  const server = app.listen(env.port, () => {
    console.log('[api] Premium Squares API listening on http://localhost:' + env.port);
    console.log('[api] Image storage: ' + activeProvider);
  });

  let closing = false;
  const shutdown = (signal) => {
    if (closing) return;
    closing = true;
    console.log('[api] ' + signal + ' received, shutting down');
    server.close(async () => {
      await disconnectDatabase().catch(() => {});
      process.exit(0);
    });
    // Do not hang forever on a stuck connection.
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[api] Failed to start: ' + err.message);
  process.exit(1);
});
