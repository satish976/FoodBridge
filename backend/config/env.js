const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const env = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/foodbridge',
  useInMemoryFallback: process.env.USE_INMEMORY_MONGO_FALLBACK === 'true',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'test' ? 'foodbridge_test_secret_key_only' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 5,
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL || 'admin@foodbridge.local',
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || '',
  seedDemoPassword: process.env.SEED_DEMO_PASSWORD || '',
};

if (!env.jwtSecret) {
  if (env.nodeEnv === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable must be configured in production.');
  }
  env.jwtSecret = 'foodbridge_local_dev_fallback_secret_change_me';
}

module.exports = env;
