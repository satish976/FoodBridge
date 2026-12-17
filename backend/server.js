const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { seedIfEmpty } = require('./scripts/seedData');

let server = null;

async function startServer() {
  try {
    const { usingInMemoryDb } = await connectDB();
    console.log(`[DB] Connected to MongoDB (${usingInMemoryDb ? 'in-memory dev fallback' : 'persistent'})`);

    if (usingInMemoryDb && env.nodeEnv !== 'production') {
      const seeded = await seedIfEmpty();
      if (seeded) {
        console.log('[SEED] Auto-seeded ephemeral development database:', seeded);
      }
    }

    server = app.listen(env.port, () => {
      console.log(`[SERVER] FoodBridge backend running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('[SERVER] Failed to start server:', err);
    process.exit(1);
  }
}

async function shutdown() {
  console.log('\n[SERVER] Shutting down gracefully...');
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

startServer();
