const dns = require('node:dns');
const mongoose = require('mongoose');
const { seedIfEmpty } = require('../seed/seedData');

const globalCache = globalThis.__roomiefindMongoCache || {
  conn: null,
  promise: null,
  seeded: false
};
globalThis.__roomiefindMongoCache = globalCache;

async function connectDB(uriOverride) {
  const hasOverride = Boolean(uriOverride);

  if (!hasOverride && globalCache.promise) {
    return globalCache.promise;
  }

  if (!hasOverride && mongoose.connection.readyState === 1 && globalCache.seeded) {
    globalCache.conn = mongoose.connection;
    return mongoose.connection;
  }

  const mongoUri = uriOverride || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/roomiefind';

  // On some Windows setups Node's c-ares resolver defaults to loopback 127.0.0.1:53,
  // causing querySrv ECONNREFUSED for mongodb+srv:// URIs. Fall back to public DNS.
  if (mongoUri.startsWith('mongodb+srv://')) {
    const currentServers = dns.getServers();
    if (
      currentServers.length === 0 ||
      currentServers.every((s) => s === '127.0.0.1' || s === '::1')
    ) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
  }

  const connectPromise = (async () => {
    try {
      const conn =
        !hasOverride && mongoose.connection.readyState === 1
          ? { connection: mongoose.connection }
          : await mongoose.connect(mongoUri, {
              serverSelectionTimeoutMS: 10000,
              maxPoolSize: 10
            });

      if (hasOverride || !globalCache.seeded) {
        console.log(`✅ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        await seedIfEmpty();
        if (!hasOverride) {
          globalCache.seeded = true;
        }
      }

      if (!hasOverride) {
        globalCache.conn = conn.connection;
      }
      return conn.connection;
    } catch (err) {
      if (!hasOverride) {
        globalCache.conn = null;
      }
      console.error('❌ MongoDB connection error:', err.message);
      console.error('   Ensure MongoDB (mongod) is running or set MONGODB_URI in server/.env');
      throw err;
    } finally {
      if (!hasOverride && globalCache.promise === connectPromise) {
        globalCache.promise = null;
      }
    }
  })();

  if (!hasOverride) {
    globalCache.promise = connectPromise;
  }

  return connectPromise;
}

module.exports = { connectDB };
