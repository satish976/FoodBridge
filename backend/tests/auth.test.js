const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri('foodbridge_test_auth'));
});

afterEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

const donorPayload = {
  name: 'Anita Rao',
  email: 'anita.donor@example.com',
  phone: '+91 98450 12345',
  password: 'Password123!',
  confirmPassword: 'Password123!',
  role: 'donor',
  donorProfile: {
    organizationName: 'Green Spoon Kitchen',
    category: 'Restaurant',
    location: 'Jayanagar',
    address: '4th Block, Jayanagar, Bengaluru',
  },
};

const ngoPayload = {
  name: 'Suresh Menon',
  email: 'suresh.ngo@example.com',
  phone: '+91 99000 54321',
  password: 'Password123!',
  confirmPassword: 'Password123!',
  role: 'ngo',
  ngoProfile: {
    organizationName: 'Care Hands Trust',
    registrationNumber: 'NGO-BLR-991',
    contactPerson: 'Suresh Menon',
    location: 'Banashankari',
    address: '3rd Stage, Banashankari, Bengaluru',
    description: 'Serving nutritious meals to shelters.',
  },
};

describe('Authentication & Authorization API', () => {
  it('registers a donor successfully and never exposes password hash', async () => {
    const res = await request(app).post('/api/auth/register').send(donorPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('anita.donor@example.com');
    expect(res.body.data.user.role).toBe('donor');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('prevents duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send(donorPayload);
    const res = await request(app).post('/api/auth/register').send(donorPayload);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('blocks public registration as admin', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...donorPayload, email: 'hack@example.com', role: 'admin' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('logs in with valid credentials and rejects invalid credentials', async () => {
    await request(app).post('/api/auth/register').send(ngoPayload);

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: ngoPayload.email,
      password: ngoPayload.password,
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.data.user.role).toBe('ngo');
    expect(goodLogin.body.data.user.password).toBeUndefined();

    const badLogin = await request(app).post('/api/auth/login').send({
      email: ngoPayload.email,
      password: 'WrongPassword!',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.success).toBe(false);
  });

  it('rejects unauthenticated requests to protected routes', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('enforces role-based authorization strictly', async () => {
    const donorRes = await request(app).post('/api/auth/register').send(donorPayload);
    const ngoRes = await request(app).post('/api/auth/register').send(ngoPayload);

    const donorToken = donorRes.body.data.token;
    const ngoToken = ngoRes.body.data.token;

    // Donor cannot access NGO or Admin dashboard
    const donorToNgo = await request(app)
      .get('/api/dashboard/ngo')
      .set('Authorization', `Bearer ${donorToken}`);
    expect(donorToNgo.status).toBe(403);

    const donorToAdmin = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${donorToken}`);
    expect(donorToAdmin.status).toBe(403);

    // NGO cannot access Donor dashboard
    const ngoToDonor = await request(app)
      .get('/api/dashboard/donor')
      .set('Authorization', `Bearer ${ngoToken}`);
    expect(ngoToDonor.status).toBe(403);
  });
});
