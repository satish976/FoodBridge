const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const env = require('../config/env');

async function seedAdmin() {
  try {
    if (!env.seedAdminPassword) {
      throw new Error(
        'SEED_ADMIN_PASSWORD is required in backend/.env to create the initial administrator account.'
      );
    }

    const { usingInMemoryDb } = await connectDB();
    if (usingInMemoryDb) {
      console.warn(
        '[ADMIN SEED] Warning: Connected to ephemeral mongodb-memory-server. Start persistent MongoDB for permanent storage.'
      );
    }

    const email = env.seedAdminEmail.toLowerCase();
    const existing = await User.findOne({ email });

    if (existing) {
      if (existing.role !== 'admin') {
        throw new Error(`An existing non-admin account already uses ${email}.`);
      }
      console.log(`[ADMIN SEED] Administrator account already exists for ${email}.`);
      await disconnectDB();
      process.exit(0);
    }

    const admin = await User.create({
      name: 'Platform Administrator',
      email,
      phone: '+91 98450 00001',
      password: env.seedAdminPassword,
      role: 'admin',
      accountStatus: 'active',
    });

    await AuditLog.create({
      performedBy: admin._id,
      action: 'ADMIN_SEED_CREATED',
      targetType: 'User',
      targetId: admin._id,
      description: `Initial administrator account provisioned for ${admin.email}`,
    });

    console.log(`[ADMIN SEED] Successfully created first admin account: ${admin.email}`);
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('[ADMIN SEED] Error:', err.message);
    await disconnectDB();
    process.exit(1);
  }
}

seedAdmin();
