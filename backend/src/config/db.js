const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { env } = require('./env');

let memoryServer = null;

const CONNECT_ATTEMPTS = 5;
const CONNECT_RETRY_MS = 3000;
const NETWORK_ERROR_CODES = ['ENOTFOUND', 'ETIMEOUT', 'ETIMEDOUT', 'ESERVFAIL', 'ECONNREFUSED', 'ECONNRESET', 'EAI_AGAIN'];

function isNetworkError(err) {
  if (NETWORK_ERROR_CODES.includes(err.code)) return true;
  return ['MongooseServerSelectionError', 'MongoNetworkError', 'MongoServerSelectionError'].includes(err.name);
}

/**
 * Starts a local MongoDB for development. Data is kept in backend/.data so
 * it survives restarts. The package is a dev dependency and is only loaded
 * when this path is taken.
 */
async function startMemoryDatabase() {
  const { MongoMemoryServer } = require('mongodb-memory-server');
  // Tests get a throwaway database; development keeps its data on disk.
  const instance = { dbName: 'premium-squares' };
  if (env.nodeEnv !== 'test') {
    instance.dbPath = path.join(__dirname, '..', '..', '.data', 'mongo');
    instance.storageEngine = 'wiredTiger';
    fs.mkdirSync(instance.dbPath, { recursive: true });
  }

  memoryServer = await MongoMemoryServer.create({ instance });
  return memoryServer.getUri('premium-squares');
}

async function connectDatabase() {
  const uri = env.mongoUri || (env.useMemoryDb ? await startMemoryDatabase() : '');
  if (!uri) throw new Error('No database configured.');

  mongoose.set('strictQuery', true);

  // The connection can drop and recover while the server runs. These are
  // logged so the cause is visible, and listened for so that a connection
  // error is never treated as fatal.
  mongoose.connection.on('error', (err) => console.error('[db] Connection error: ' + err.message));
  mongoose.connection.on('disconnected', () => console.warn('[db] Disconnected. Reconnecting automatically.'));
  mongoose.connection.on('reconnected', () => console.log('[db] Reconnected'));

  const options = {
    serverSelectionTimeoutMS: 10000,
    // Each Vercel function instance keeps its own connections; a small
    // pool stays well inside the free database's connection limit.
    ...(process.env.VERCEL ? { maxPoolSize: 5 } : {}),
    // The local development database is stopped abruptly when the process
    // ends. Waiting for the journal means a saved record is really on disk.
    ...(memoryServer ? { writeConcern: { w: 1, journal: true } } : {})
  };

  // A failed address lookup or an unreachable server is often momentary, so
  // those are tried again. Anything else, such as a wrong password, is not.
  for (let attempt = 1; ; attempt += 1) {
    try {
      await mongoose.connect(uri, options);
      break;
    } catch (err) {
      if (!isNetworkError(err) || attempt >= CONNECT_ATTEMPTS) throw err;
      console.warn(
        '[db] Could not reach the database (' + err.message + '). Trying again, attempt ' +
          (attempt + 1) + ' of ' + CONNECT_ATTEMPTS + '.'
      );
      await mongoose.disconnect().catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, CONNECT_RETRY_MS));
    }
  }
  console.log('[db] Connected to MongoDB' + (memoryServer ? ' (local development database)' : ''));
}

async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    // Keep development files so the next start sees the same data.
    await memoryServer.stop({ doCleanup: env.nodeEnv === 'test' });
    memoryServer = null;
  }
}

function isDatabaseReady() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectDatabase, disconnectDatabase, isDatabaseReady };
