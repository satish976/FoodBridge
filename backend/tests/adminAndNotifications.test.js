const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const { seedDemoDatabase } = require('../scripts/seedData');
const env = require('../config/env');

let mongoServer;
let adminToken;
let donorToken;
let ngoToken;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri('foodbridge_test_admin'));

  await seedDemoDatabase({ clearExisting: true });

  const adminLogin = await request(app).post('/api/auth/login').send({
    email: env.seedAdminEmail,
    password: env.seedAdminPassword || 'Admin@FoodBridge2026',
  });
  adminToken = adminLogin.body.data.token;

  const donorLogin = await request(app).post('/api/auth/login').send({
    email: 'donor.jayanagar@foodbridge.demo',
    password: env.seedDemoPassword || 'Demo@FoodBridge2026',
  });
  donorToken = donorLogin.body.data.token;

  const ngoLogin = await request(app).post('/api/auth/login').send({
    email: 'ngo.jayanagar@foodbridge.demo',
    password: env.seedDemoPassword || 'Demo@FoodBridge2026',
  });
  ngoToken = ngoLogin.body.data.token;
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Admin Analytics, Notifications, Matching & Dashboards', () => {
  it('returns real database-driven public impact statistics', async () => {
    const res = await request(app).get('/api/dashboard/public-impact');
    expect(res.status).toBe(200);
    expect(res.body.data.totalDonations).toBe(15);
    expect(res.body.data.registeredDonors).toBe(5);
    expect(res.body.data.partnerNgos).toBe(5);
    expect(res.body.data.mealsRedistributed).toBe(260); // 120 + 50 + 90 completed demo pickups
  });

  it('returns donor, ngo, recommended donations, and admin analytics data', async () => {
    const [donorDash, ngoDash, recommended, adminDash, analytics] = await Promise.all([
      request(app).get('/api/dashboard/donor').set('Authorization', `Bearer ${donorToken}`),
      request(app).get('/api/dashboard/ngo').set('Authorization', `Bearer ${ngoToken}`),
      request(app).get('/api/donations/recommended').set('Authorization', `Bearer ${ngoToken}`),
      request(app).get('/api/dashboard/admin').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/admin/analytics').set('Authorization', `Bearer ${adminToken}`),
    ]);

    expect(donorDash.status).toBe(200);
    expect(donorDash.body.data.stats.totalDonations).toBeGreaterThanOrEqual(3);

    expect(ngoDash.status).toBe(200);
    expect(ngoDash.body.data.stats.availableDonations).toBeGreaterThan(0);

    expect(recommended.status).toBe(200);
    expect(recommended.body.data.recommendations.length).toBeGreaterThan(0);
    expect(recommended.body.data.recommendations[0].matchReasons.length).toBeGreaterThan(0);

    expect(adminDash.status).toBe(200);
    expect(adminDash.body.data.charts.categoryDistribution.length).toBeGreaterThan(0);
    expect(adminDash.body.data.charts.requestStatus.length).toBeGreaterThan(0);

    expect(analytics.status).toBe(200);
    expect(analytics.body.data.summary.totalMealsRedistributed).toBe(260);

    const badAnalyticsDate = await request(app)
      .get('/api/admin/analytics?startDate=not-a-date')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badAnalyticsDate.status).toBe(400);
  });

  it('manages notifications and admin user status with audit logging', async () => {
    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${ngoToken}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.unreadCount).toBeGreaterThan(0);

    const firstId = notifRes.body.data.notifications[0]._id;
    const markOne = await request(app)
      .patch(`/api/notifications/${firstId}/read`)
      .set('Authorization', `Bearer ${ngoToken}`);
    expect(markOne.status).toBe(200);
    expect(markOne.body.data.notification.isRead).toBe(true);

    // Admin deactivates and reactivates a user and records audit log
    const usersRes = await request(app)
      .get('/api/admin/users?role=donor')
      .set('Authorization', `Bearer ${adminToken}`);
    const targetUser = usersRes.body.data.users[0];

    const deactivate = await request(app)
      .patch(`/api/admin/users/${targetUser._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ accountStatus: 'inactive' });
    expect(deactivate.status).toBe(200);
    expect(deactivate.body.data.user.accountStatus).toBe('inactive');

    const reactivate = await request(app)
      .patch(`/api/admin/users/${targetUser._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ accountStatus: 'active' });
    expect(reactivate.status).toBe(200);

    const logsRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.data.logs.some((l) => l.action === 'USER_DEACTIVATED')).toBe(true);
  });
});
