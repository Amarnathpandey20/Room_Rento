const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { resetAndSeed, seedIfEmpty } = require('./seedData');

async function run() {
  const shouldReset = process.argv.includes('--reset');
  await connectDB();

  if (shouldReset) {
    await resetAndSeed();
  } else {
    await seedIfEmpty();
  }

  await mongoose.disconnect();
  console.log('✅ Seed script finished.');
}

run().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
