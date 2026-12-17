const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const Donation = require('../models/Donation');

let mongoServer;
let donorToken;
let ngoToken;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri('foodbridge_test_donations'));

  const donorRes = await request(app).post('/api/auth/register').send({
    name: 'Donor One',
    email: 'donor1@example.com',
    phone: '+91 98450 11111',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    role: 'donor',
    donorProfile: {
      organizationName: 'BTM Tiffins',
      category: 'Restaurant',
      location: 'BTM Layout',
      address: '2nd Stage, BTM Layout',
    },
  });
  donorToken = donorRes.body.data.token;

  const ngoRes = await request(app).post('/api/auth/register').send({
    name: 'NGO One',
    email: 'ngo1@example.com',
    phone: '+91 99000 11111',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    role: 'ngo',
    ngoProfile: {
      organizationName: 'Hope Trust',
      contactPerson: 'NGO One',
      location: 'BTM Layout',
      address: '1st Stage, BTM Layout',
      description: 'Community outreach',
    },
  });
  ngoToken = ngoRes.body.data.token;
});

afterEach(async () => {
  await Donation.deleteMany({});
});

afterAll(async () => {
  await User.deleteMany({});
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

function buildDonation(overrides = {}) {
  const now = Date.now();
  return {
    foodName: 'Vegetable Rice',
    category: 'Cooked Meals',
    description: 'Freshly packed lunch containers',
    quantity: 50,
    unit: 'Meals',
    preparationDate: new Date(now - 60 * 60 * 1000).toISOString(),
    expiryDate: new Date(now + 10 * 60 * 60 * 1000).toISOString(),
    pickupAddress: '2nd Stage, BTM Layout',
    city: 'BTM Layout',
    state: 'Karnataka',
    pincode: '560076',
    storageInstructions: 'Keep warm',
    ...overrides,
  };
}

describe('Donations API', () => {
  it('allows donor to create a valid donation and rejects NGO creating one', async () => {
    const ngoAttempt = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${ngoToken}`)
      .send(buildDonation());
    expect(ngoAttempt.status).toBe(403);

    const res = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${donorToken}`)
      .send(buildDonation());
    expect(res.status).toBe(201);
    expect(res.body.data.donation.foodName).toBe('Vegetable Rice');
    expect(res.body.data.donation.remainingQuantity).toBe(50);
  });

  it('rejects expired food and invalid expiry before preparation time', async () => {
    const now = Date.now();
    const expiredRes = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${donorToken}`)
      .send(
        buildDonation({
          preparationDate: new Date(now - 5 * 60 * 60 * 1000).toISOString(),
          expiryDate: new Date(now - 1 * 60 * 60 * 1000).toISOString(),
        })
      );
    expect(expiredRes.status).toBe(400);

    const invalidOrderRes = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${donorToken}`)
      .send(
        buildDonation({
          preparationDate: new Date(now + 5 * 60 * 60 * 1000).toISOString(),
          expiryDate: new Date(now + 2 * 60 * 60 * 1000).toISOString(),
        })
      );
    expect(invalidOrderRes.status).toBe(400);
  });

  it('updates donation details and filters expired donations from NGO explore list', async () => {
    const created = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${donorToken}`)
      .send(buildDonation());
    const id = created.body.data.donation._id;

    const updated = await request(app)
      .put(`/api/donations/${id}`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ foodName: 'Vegetable Pulao', quantity: 60 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.donation.foodName).toBe('Vegetable Pulao');
    expect(updated.body.data.donation.remainingQuantity).toBe(60);

    // Seed an expired donation directly in DB
    const donor = await User.findOne({ email: 'donor1@example.com' });
    await Donation.create({
      ...buildDonation({ foodName: 'Old Bread' }),
      donorId: donor._id,
      remainingQuantity: 10,
      expiryDate: new Date(Date.now() - 60 * 60 * 1000),
      status: 'Available',
    });

    const exploreRes = await request(app)
      .get('/api/donations?search=Old')
      .set('Authorization', `Bearer ${ngoToken}`);
    expect(exploreRes.status).toBe(200);
    expect(exploreRes.body.data.donations).toHaveLength(0);

    const badUpdatePincode = await request(app)
      .put(`/api/donations/${id}`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ pincode: '!' });
    expect(badUpdatePincode.status).toBe(400);

    const badHistoryDate = await request(app)
      .get('/api/donations/my-donations?startDate=invalid-date')
      .set('Authorization', `Bearer ${donorToken}`);
    expect(badHistoryDate.status).toBe(400);
  });
});
