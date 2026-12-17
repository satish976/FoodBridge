const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;
let usingInMemoryDb = false;

/**
 * Connect to MongoDB via MONGO_URI.
 * In development (when USE_INMEMORY_MONGO_FALLBACK=true) or test environments,
 * falls back to mongodb-memory-server if a local MongoDB instance is unavailable.
 */
async function connectDB(customUri) {
  const uri = customUri || env.mongoUri;

  if (mongoose.connection.readyState === 1) {
    return { connection: mongoose.connection, usingInMemoryDb };
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: env.nodeEnv === 'production' ? 10000 : 3000,
    });
    usingInMemoryDb = false;
    return { connection: mongoose.connection, usingInMemoryDb };
  } catch (err) {
    const canFallback =
      env.nodeEnv !== 'production' && (env.useInMemoryFallback || env.nodeEnv === 'test');

    if (!canFallback) {
      throw err;
    }

    console.warn(
      `[DB] Could not connect to MongoDB at ${uri} (${err.message}). Starting local mongodb-memory-server fallback for ${env.nodeEnv}...`
    );
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri('foodbridge');
    await mongoose.connect(memUri);
    usingInMemoryDb = true;
    console.warn('[DB] Connected to local mongodb-memory-server instance (ephemeral dev/test mode).');
    return { connection: mongoose.connection, usingInMemoryDb };
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  usingInMemoryDb = false;
}

/**
 * Detects whether the connected MongoDB deployment supports multi-document ACID transactions
 * (requires a replica set or mongos; standalone local mongod does not support transactions).
 */
async function supportsTransactions() {
  try {
    const admin = mongoose.connection.db.admin();
    const info = await admin.command({ hello: 1 });
    return Boolean(info.setName || info.msg === 'isdbgrid');
  } catch {
    return false;
  }
}

function isUsingInMemoryDb() {
  return usingInMemoryDb;
}

module.exports = {
  connectDB,
  disconnectDB,
  supportsTransactions,
  isUsingInMemoryDb,
};
