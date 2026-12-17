const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const Donation = require('../models/Donation');
const DonationRequest = require('../models/DonationRequest');
const Notification = require('../models/Notification');

let mongoServer;
let donorToken;
let ngo1Token;
let ngo2Token;
let donorUser;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri('foodbridge_test_requests'));

  const dRes = await request(app).post('/api/auth/register').send({
    name: 'Donor Main',
    email: 'donor.req@example.com',
    phone: '+91 98450 22222',
    password: 'Password123!',
    role: 'donor',
    donorProfile: {
      organizationName: 'Jayanagar Kitchen',
      category: 'Restaurant',
      location: 'Jayanagar',
      address: '4th Block, Jayanagar',
    },
  });
  donorToken = dRes.body.data.token;
  donorUser = dRes.body.data.user;

  const n1Res = await request(app).post('/api/auth/register').send({
    name: 'NGO Alpha',
    email: 'ngo.alpha@example.com',
    phone: '+91 99000 22222',
    password: 'Password123!',
    role: 'ngo',
    ngoProfile: {
      organizationName: 'Alpha Trust',
      contactPerson: 'NGO Alpha',
      location: 'Jayanagar',
      address: '9th Block, Jayanagar',
      description: 'Shelter meals',
    },
  });
  ngo1Token = n1Res.body.data.token;

  const n2Res = await request(app).post('/api/auth/register').send({
    name: 'NGO Beta',
    email: 'ngo.beta@example.com',
    phone: '+91 99000 33333',
    password: 'Password123!',
    role: 'ngo',
    ngoProfile: {
      organizationName: 'Beta Foundation',
      contactPerson: 'NGO Beta',
      location: 'JP Nagar',
      address: '2nd Phase, JP Nagar',
      description: 'Community food bank',
    },
  });
  ngo2Token = n2Res.body.data.token;
});

afterEach(async () => {
  await Promise.all([
    Notification.deleteMany({}),
    DonationRequest.deleteMany({}),
    Donation.deleteMany({}),
  ]);
});

afterAll(async () => {
  await User.deleteMany({});
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

async function createSampleDonation(qty = 40, expiryOffsetHours = 12) {
  const now = Date.now();
  const res = await request(app)
    .post('/api/donations')
    .set('Authorization', `Bearer ${donorToken}`)
    .send({
      foodName: 'Steamed Idli Packs',
      category: 'Cooked Meals',
      description: 'Fresh breakfast surplus',
      quantity: qty,
      unit: 'Meals',
      preparationDate: new Date(now - 60 * 60 * 1000).toISOString(),
      expiryDate: new Date(now + expiryOffsetHours * 60 * 60 * 1000).toISOString(),
      pickupAddress: '4th Block, Jayanagar',
      city: 'Jayanagar',
      state: 'Karnataka',
      pincode: '560011',
    });
  return res.body.data.donation;
}

describe('Donation Requests, Over-Allocation Prevention & Pickup Verification', () => {
  it('completes full request -> approve -> verify pickup -> blocks code reuse and deletion', async () => {
    const donation = await createSampleDonation(40);

    // NGO1 requests 25 meals
    const reqRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${ngo1Token}`)
      .send({
        donationId: donation._id,
        requestedQuantity: 25,
        beneficiaryCount: 25,
        pickupContact: 'Ramesh',
        pickupPhone: '+91 99000 22222',
        message: 'Picking up at 1 PM',
      });
    expect(reqRes.status).toBe(201);
    const requestId = reqRes.body.data.request._id;

    // Duplicate active request by same NGO prevented
    const dupRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${ngo1Token}`)
      .send({
        donationId: donation._id,
        requestedQuantity: 10,
        beneficiaryCount: 10,
        pickupContact: 'Ramesh',
        pickupPhone: '+91 99000 22222',
      });
    expect(dupRes.status).toBe(409);

    // Donor approves request
    const approveRes = await request(app)
      .patch(`/api/requests/${requestId}/approve`)
      .set('Authorization', `Bearer ${donorToken}`);
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.request.status).toBe('Ready for Pickup');
    const pickupCode = approveRes.body.data.request.pickupCode;
    expect(pickupCode).toMatch(/^FB-[A-Z0-9]{8}$/);

    // Duplicate approval prevented
    const dupApprove = await request(app)
      .patch(`/api/requests/${requestId}/approve`)
      .set('Authorization', `Bearer ${donorToken}`);
    expect(dupApprove.status).toBe(400);

    // Wrong pickup code rejected
    const badVerify = await request(app)
      .post(`/api/requests/${requestId}/verify-pickup`)
      .set('Authorization', `Bearer ${ngo1Token}`)
      .send({ pickupCode: 'FB-WRONG123' });
    expect(badVerify.status).toBe(400);

    // Valid pickup code completes pickup
    const goodVerify = await request(app)
      .post(`/api/requests/${requestId}/verify-pickup`)
      .set('Authorization', `Bearer ${ngo1Token}`)
      .send({ pickupCode });
    expect(goodVerify.status).toBe(200);
    expect(goodVerify.body.data.request.status).toBe('Completed');

    // Code cannot be reused
    const reuseVerify = await request(app)
      .post(`/api/requests/${requestId}/verify-pickup`)
      .set('Authorization', `Bearer ${ngo1Token}`)
      .send({ pickupCode });
    expect(reuseVerify.status).toBe(400);

    // Donation with completed transaction cannot be deleted
    const deleteRes = await request(app)
      .delete(`/api/donations/${donation._id}`)
      .set('Authorization', `Bearer ${donorToken}`);
    expect(deleteRes.status).toBe(400);
  });

  it('prevents over-allocation under simultaneous approval requests', async () => {
    const donation = await createSampleDonation(30);

    const r1 = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${ngo1Token}`)
      .send({
        donationId: donation._id,
        requestedQuantity: 20,
        beneficiaryCount: 20,
        pickupContact: 'Alpha',
        pickupPhone: '+91 99000 22222',
      });

    const r2 = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${ngo2Token}`)
      .send({
        donationId: donation._id,
        requestedQuantity: 20,
        beneficiaryCount: 20,
        pickupContact: 'Beta',
        pickupPhone: '+91 99000 33333',
      });

    const [a1, a2] = await Promise.all([
      request(app)
        .patch(`/api/requests/${r1.body.data.request._id}/approve`)
        .set('Authorization', `Bearer ${donorToken}`),
      request(app)
        .patch(`/api/requests/${r2.body.data.request._id}/approve`)
        .set('Authorization', `Bearer ${donorToken}`),
    ]);

    const statuses = [a1.status, a2.status].sort();
    expect(statuses).toEqual([200, 400]);

    const updatedDonation = await Donation.findById(donation._id);
    expect(updatedDonation.remainingQuantity).toBe(10);
    expect(updatedDonation.reservedQuantity).toBe(20);
  });

  it('prevents requesting or approving expired donations and supports rejection', async () => {
    const expiredDonation = await Donation.create({
      donorId: donorUser._id,
      foodName: 'Expired Chapati',
      category: 'Cooked Meals',
      quantity: 20,
      remainingQuantity: 20,
      unit: 'Meals',
      preparationDate: new Date(Date.now() - 5 * 60 * 60 * 1000),
      expiryDate: new Date(Date.now() - 10 * 60 * 1000),
      pickupAddress: 'Jayanagar',
      city: 'Jayanagar',
      state: 'Karnataka',
      pincode: '560011',
      status: 'Available',
    });

    const reqExpired = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${ngo1Token}`)
      .send({
        donationId: expiredDonation._id,
        requestedQuantity: 10,
        beneficiaryCount: 10,
        pickupContact: 'Alpha',
        pickupPhone: '+91 99000 22222',
      });
    expect(reqExpired.status).toBe(400);

    // Valid donation -> request -> reject
    const activeDonation = await createSampleDonation(25);
    const reqActive = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${ngo1Token}`)
      .send({
        donationId: activeDonation._id,
        requestedQuantity: 10,
        beneficiaryCount: 10,
        pickupContact: 'Alpha',
        pickupPhone: '+91 99000 22222',
      });

    const rejectRes = await request(app)
      .patch(`/api/requests/${reqActive.body.data.request._id}/reject`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ rejectionReason: 'Already committed offline' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.request.status).toBe('Rejected');
  });
});
