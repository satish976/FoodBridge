const { connectDB, disconnectDB } = require('../config/db');
const { seedDemoDatabase } = require('./seedData');

async function runSeed() {
  try {
    const { usingInMemoryDb } = await connectDB();
    if (usingInMemoryDb) {
      console.warn(
        '[SEED] Warning: Seeded an ephemeral mongodb-memory-server instance because local MongoDB is not running. Data will not persist after this process exits.'
      );
    }
    const summary = await seedDemoDatabase({ clearExisting: true });
    console.log('[SEED] FoodBridge demonstration data seeded successfully:', summary);
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('[SEED] Failed to seed database:', err);
    await disconnectDB();
    process.exit(1);
  }
}

runSeed();
