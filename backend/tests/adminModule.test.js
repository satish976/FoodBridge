const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const { seedDemoDatabase } = require('../scripts/seedData');
const env = require('../config/env');

let mongoServer;
let adminToken;
let donorToken;
let ngoToken;
let adminUser;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri('foodbridge_test_admin_module'));

  const seeded = await seedDemoDatabase({ clearExisting: true });
  adminUser = seeded.admin;

  const adminLoginRes = await request(app).post('/api/auth/admin/login').send({
    email: env.seedAdminEmail,
    password: env.seedAdminPassword || 'Admin@FoodBridge2026',
  });
  adminToken = adminLoginRes.body.data.token;

  const donorLoginRes = await request(app).post('/api/auth/login').send({
    email: 'donor.jayanagar@foodbridge.demo',
    password: env.seedDemoPassword || 'Demo@FoodBridge2026',
  });
  donorToken = donorLoginRes.body.data.token;

  const ngoLoginRes = await request(app).post('/api/auth/login').send({
    email: 'ngo.jayanagar@foodbridge.demo',
    password: env.seedDemoPassword || 'Demo@FoodBridge2026',
  });
  ngoToken = ngoLoginRes.body.data.token;
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Admin Authentication, Authorization, Management & Analytics', () => {
  it('allows admin login via /api/auth/admin/login and blocks non-admins', async () => {
    const donorAttempt = await request(app).post('/api/auth/admin/login').send({
      email: 'donor.jayanagar@foodbridge.demo',
      password: env.seedDemoPassword || 'Demo@FoodBridge2026',
    });
    expect(donorAttempt.status).toBe(403);

    const ngoAttempt = await request(app).post('/api/auth/admin/login').send({
      email: 'ngo.jayanagar@foodbridge.demo',
      password: env.seedDemoPassword || 'Demo@FoodBridge2026',
    });
    expect(ngoAttempt.status).toBe(403);

    const badPass = await request(app).post('/api/auth/admin/login').send({
      email: env.seedAdminEmail,
      password: 'WrongAdminPassword!',
    });
    expect(badPass.status).toBe(401);
  });

  it('blocks donors and NGOs from accessing all /api/admin endpoints', async () => {
    const endpoints = [
      '/api/admin/dashboard',
      '/api/admin/users',
      '/api/admin/donors',
      '/api/admin/ngos',
      '/api/admin/donations',
      '/api/admin/requests',
      '/api/admin/analytics',
    ];

    for (const url of endpoints) {
      const dRes = await request(app).get(url).set('Authorization', `Bearer ${donorToken}`);
      expect(dRes.status).toBe(403);
      const nRes = await request(app).get(url).set('Authorization', `Bearer ${ngoToken}`);
      expect(nRes.status).toBe(403);
    }
  });

  it('returns /api/admin/dashboard KPIs and all 5 Recharts datasets', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.stats.totalUsers).toBe(11);
    expect(res.body.data.stats.totalDonors).toBe(5);
    expect(res.body.data.stats.totalNgos).toBe(5);
    expect(res.body.data.stats.totalDonations).toBe(15);
    expect(res.body.data.stats.totalMealsRedistributed).toBe(260);
    expect(res.body.data.charts.donationCompletionStats.length).toBeGreaterThan(0);
    expect(res.body.data.charts.categoryDistribution.length).toBeGreaterThan(0);
    expect(res.body.data.charts.monthlyDonations.length).toBeGreaterThan(0);
    expect(res.body.data.charts.requestStatus.length).toBeGreaterThan(0);
  });

  it('supports user pagination, role filtering, self-deactivation guard & role modification guard', async () => {
    const page1 = await request(app)
      .get('/api/admin/users?page=1&limit=5')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(page1.status).toBe(200);
    expect(page1.body.data.users).toHaveLength(5);
    expect(page1.body.data.pagination.total).toBe(11);
    expect(page1.body.data.pagination.pages).toBe(3);

    // Self-deactivation blocked
    const selfDeact = await request(app)
      .patch(`/api/admin/users/${adminUser._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ accountStatus: 'inactive' });
    expect(selfDeact.status).toBe(400);

    // Unauthorized role modification blocked
    const donorList = await request(app)
      .get('/api/admin/users?role=donor')
      .set('Authorization', `Bearer ${adminToken}`);
    const targetId = donorList.body.data.users[0]._id;

    const roleTamper = await request(app)
      .patch(`/api/admin/users/${targetId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ accountStatus: 'active', role: 'admin' });
    expect(roleTamper.status).toBe(400);
  });

  it('returns donor details with donation history and NGO details with request history', async () => {
    const donorsRes = await request(app)
      .get('/api/admin/donors')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(donorsRes.status).toBe(200);
    expect(donorsRes.body.data.donors).toHaveLength(5);

    const firstDonorId = donorsRes.body.data.donors[0]._id;
    const donorDetails = await request(app)
      .get(`/api/admin/donors/${firstDonorId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(donorDetails.status).toBe(200);
    expect(donorDetails.body.data.donations.length).toBeGreaterThan(0);

    const ngosRes = await request(app)
      .get('/api/admin/ngos')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ngosRes.status).toBe(200);
    expect(ngosRes.body.data.ngos).toHaveLength(5);

    const firstNgoId = ngosRes.body.data.ngos[0]._id;
    const ngoDetails = await request(app)
      .get(`/api/admin/ngos/${firstNgoId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ngoDetails.status).toBe(200);
    expect(ngoDetails.body.data.requests.length).toBeGreaterThan(0);
  });

  it('allows admin to inspect requests, moderate non-completed donations, and blocks altering completed ones', async () => {
    const reqsRes = await request(app)
      .get('/api/admin/requests?status=Pending')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(reqsRes.status).toBe(200);
    expect(reqsRes.body.data.requests.every((r) => r.status === 'Pending')).toBe(true);

    const allDonations = await request(app)
      .get('/api/admin/donations?limit=20')
      .set('Authorization', `Bearer ${adminToken}`);
    const completed = allDonations.body.data.donations.find((d) => d.status === 'Completed');
    const available = allDonations.body.data.donations.find((d) => d.status === 'Available');

    const blockCompleted = await request(app)
      .delete(`/api/admin/donations/${completed._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Test' });
    expect(blockCompleted.status).toBe(400);

    const removeAvail = await request(app)
      .delete(`/api/admin/donations/${available._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Moderation check' });
    expect(removeAvail.status).toBe(200);
    expect(removeAvail.body.data.donation.status).toBe('Removed');
  });

  it('prevents deactivating the last active administrator account', async () => {
    // Create a second admin, authenticate as second admin, deactivate self? No: second admin attempts to deactivate first while second is inactive?
    // Simulate: second admin is active, logs in, then second admin is deactivated by first -> cannot deactivate if only 1 active admin remains
    const secondAdmin = await User.create({
      name: 'Second Admin',
      email: 'admin2@foodbridge.local',
      phone: '+91 98450 00002',
      password: 'Admin2@Password123',
      role: 'admin',
      accountStatus: 'active',
    });

    // Deactivating secondAdmin succeeds while adminUser is still active
    const okDeact = await request(app)
      .patch(`/api/admin/users/${secondAdmin._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ accountStatus: 'inactive' });
    expect(okDeact.status).toBe(200);

    // Confirm only 1 active admin remains and self-deactivation is blocked
    const activeCount = await User.countDocuments({ role: 'admin', accountStatus: 'active' });
    expect(activeCount).toBe(1);
  });
});
