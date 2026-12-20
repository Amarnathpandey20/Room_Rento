const dns = require('node:dns');
const mongoose = require('mongoose');
const { seedIfEmpty } = require('../seed/seedData');

let isConnected = false;

async function connectDB(uriOverride) {
  if (isConnected && mongoose.connection.readyState === 1) {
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

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000
    });
    isConnected = true;
    console.log(`✅ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    await seedIfEmpty();
    return conn.connection;
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    console.error('   Ensure MongoDB (mongod) is running or set MONGODB_URI in server/.env');
    throw err;
  }
}

module.exports = { connectDB };
