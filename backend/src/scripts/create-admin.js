/**
 * Creates an admin account, or resets the password of an existing one, in
 * the database named by MONGODB_URI. Works in development and production.
 * It adds no sample data.
 *
 *   npm run create-admin
 *
 * You are asked for the name, email and password. The password is not shown
 * as you type and is never written to a file. Only its hash is stored.
 *
 * For automated setups the values can be supplied instead through the
 * ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD environment variables.
 */
const readline = require('readline');
const { env, assertConfig } = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/db');
const Admin = require('../models/Admin');
const { hashPassword, assertStrongPassword } = require('../services/auth.service');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reads answers one line at a time, from the keyboard or from piped input. */
function createPrompter() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
  const queue = [];
  const waiting = [];
  let closed = false;

  rl.on('line', (line) => (waiting.length ? waiting.shift()(line) : queue.push(line)));
  rl.on('close', () => {
    closed = true;
    waiting.splice(0).forEach((resolve) => resolve(null));
  });

  let hidden = false;
  const write = rl._writeToOutput.bind(rl);
  // While a password is being typed, echo nothing.
  rl._writeToOutput = (text) => {
    if (!hidden) write(text);
  };

  async function ask(question, { secret = false } = {}) {
    process.stdout.write(question);
    hidden = secret && process.stdin.isTTY;

    const answer = queue.length
      ? queue.shift()
      : closed
        ? null
        : await new Promise((resolve) => waiting.push(resolve));

    if (hidden) process.stdout.write('\n');
    hidden = false;

    if (answer === null) throw new Error('No input received.');
    return answer;
  }

  return { ask, close: () => rl.close() };
}

function describeDatabase() {
  if (!env.mongoUri) return 'the local development database (backend/.data)';
  // Show where the account will be created, without the credentials.
  const host = env.mongoUri.replace(/^.*@/, '').split(/[/?]/)[0];
  const name = env.mongoUri.replace(/\?.*$/, '').split('/').slice(3).join('/') || 'test';
  return 'database "' + name + '" on ' + host;
}

async function collect() {
  const fromEnv = {
    name: (process.env.ADMIN_NAME || '').trim(),
    email: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || ''
  };
  if (fromEnv.name && fromEnv.email && fromEnv.password) return fromEnv;

  const prompter = createPrompter();
  try {
    const name = (await prompter.ask('Name: ')).trim();
    const email = (await prompter.ask('Email: ')).trim().toLowerCase();
    console.log('Password rules: at least 10 characters, with an upper-case letter, a lower-case letter and a number.');
    const password = await prompter.ask('Password (hidden): ', { secret: true });
    const again = await prompter.ask('Password again: ', { secret: true });
    if (password !== again) throw new Error('The two passwords do not match.');
    return { name, email, password };
  } finally {
    prompter.close();
  }
}

async function run() {
  assertConfig();

  console.log('This creates an admin account in ' + describeDatabase() + '.\n');

  const { name, email, password } = await collect();
  if (name.length < 2) throw new Error('Enter a name.');
  if (!EMAIL.test(email)) throw new Error('Enter a valid email address.');
  assertStrongPassword(password);

  await connectDatabase();

  const passwordHash = await hashPassword(password);
  const existing = await Admin.findOne({ email });

  if (existing) {
    existing.name = name;
    existing.passwordHash = passwordHash;
    await existing.save();
    console.log('\nPassword reset for the existing admin: ' + email);
  } else {
    await Admin.create({ name, email, passwordHash, role: 'admin' });
    console.log('\nAdmin created: ' + email);
  }

  const total = await Admin.countDocuments({});
  console.log('Admin accounts in this database: ' + total);
}

run()
  .then(() => disconnectDatabase())
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error('\nCould not create the admin: ' + err.message);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });
