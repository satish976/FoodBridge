const mongoose = require('mongoose');
const Donation = require('../models/Donation');
const DonationRequest = require('../models/DonationRequest');
const ApiError = require('../utils/ApiError');
const { supportsTransactions } = require('../config/db');
const {
  generatePickupCode,
  hashPickupCode,
  verifyPickupCodeHash,
  encryptPickupCode,
  decryptPickupCode,
} = require('../utils/pickupCode');
const notificationService = require('./notificationService');
const donationService = require('./donationService');

function attachDecryptedPickupCode(reqObj, canViewCode) {
  const plain = typeof reqObj.toJSON === 'function' ? reqObj.toJSON() : { ...reqObj };
  if (
    canViewCode &&
    ['Approved', 'Ready for Pickup'].includes(plain.status) &&
    reqObj.pickupCodeEncrypted
  ) {
    plain.pickupCode = decryptPickupCode(reqObj.pickupCodeEncrypted);
  } else {
    plain.pickupCode = null;
  }
  delete plain.pickupCodeEncrypted;
  delete plain.pickupCodeHash;
  return plain;
}

async function createRequest(ngoUser, payload) {
  await donationService.syncExpiredDonations();

  const { donationId, requestedQuantity, beneficiaryCount, pickupContact, pickupPhone, message } =
    payload;
  const qty = Number(requestedQuantity);

  const donation = await Donation.findById(donationId);
  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  if (donation.donorId.toString() === ngoUser._id.toString()) {
    throw new ApiError(400, 'You cannot request your own donation');
  }

  if (!['Available', 'Partially Reserved'].includes(donation.status)) {
    throw new ApiError(400, `This donation is currently "${donation.status}" and unavailable for requests`);
  }

  if (new Date(donation.expiryDate) <= new Date()) {
    donation.status = 'Expired';
    await donation.save();
    throw new ApiError(400, 'Cannot request an expired donation');
  }

  if (qty <= 0 || qty > donation.remainingQuantity) {
    throw new ApiError(
      400,
      `Requested quantity must be between 1 and available quantity (${donation.remainingQuantity} ${donation.unit})`
    );
  }

  const duplicate = await DonationRequest.findOne({
    donationId,
    ngoId: ngoUser._id,
    status: { $in: ['Pending', 'Approved', 'Ready for Pickup'] },
  });

  if (duplicate) {
    throw new ApiError(
      409,
      'Your organization already has an active request for this donation'
    );
  }

  const requestDoc = await DonationRequest.create({
    donationId: donation._id,
    ngoId: ngoUser._id,
    donorId: donation.donorId,
    requestedQuantity: qty,
    beneficiaryCount: Number(beneficiaryCount),
    pickupContact,
    pickupPhone,
    message: message || '',
    status: 'Pending',
  });

  const ngoName = ngoUser.ngoProfile?.organizationName || ngoUser.name;
  await notificationService.createNotification({
    userId: donation.donorId,
    title: 'New Food Donation Request',
    message: `${ngoName} requested ${qty} ${donation.unit} of "${donation.foodName}".`,
    type: 'request_received',
    relatedDonationId: donation._id,
    relatedRequestId: requestDoc._id,
  });

  return requestDoc.populate([
    { path: 'donationId', select: 'foodName category quantity remainingQuantity unit expiryDate pickupAddress city status' },
    { path: 'donorId', select: 'name email phone donorProfile' },
  ]);
}

async function getMyRequests(ngoId, query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = { ngoId };
  if (query.status && query.status !== 'All') {
    if (query.status === 'approved_group') {
      filter.status = { $in: ['Approved', 'Ready for Pickup'] };
    } else {
      filter.status = query.status;
    }
  }

  const [docs, total] = await Promise.all([
    DonationRequest.find(filter)
      .select('+pickupCodeEncrypted')
      .populate('donationId', 'foodName category quantity remainingQuantity unit expiryDate pickupAddress city state pincode storageInstructions image status')
      .populate('donorId', 'name email phone donorProfile')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    DonationRequest.countDocuments(filter),
  ]);

  const requests = docs.map((doc) => attachDecryptedPickupCode(doc, true));

  return {
    requests,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  };
}

async function getReceivedRequests(donorId, query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = { donorId };
  if (query.status && query.status !== 'All') {
    filter.status = query.status;
  }
  if (query.donationId) {
    filter.donationId = query.donationId;
  }

  const [docs, total] = await Promise.all([
    DonationRequest.find(filter)
      .select('+pickupCodeEncrypted')
      .populate('donationId', 'foodName category quantity remainingQuantity reservedQuantity unit expiryDate pickupAddress city status')
      .populate('ngoId', 'name email phone ngoProfile')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    DonationRequest.countDocuments(filter),
  ]);

  const requests = docs.map((doc) => attachDecryptedPickupCode(doc, true));

  return {
    requests,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  };
}

async function getRequestById(requestId, currentUser) {
  const doc = await DonationRequest.findById(requestId)
    .select('+pickupCodeEncrypted')
    .populate('donationId', 'foodName category quantity remainingQuantity reservedQuantity unit preparationDate expiryDate pickupAddress city state pincode storageInstructions image status')
    .populate('donorId', 'name email phone donorProfile')
    .populate('ngoId', 'name email phone ngoProfile');

  if (!doc) {
    throw new ApiError(404, 'Donation request not found');
  }

  const isDonor = doc.donorId?._id?.toString() === currentUser._id.toString();
  const isNgo = doc.ngoId?._id?.toString() === currentUser._id.toString();
  const isAdmin = currentUser.role === 'admin';

  if (!isDonor && !isNgo && !isAdmin) {
    throw new ApiError(403, 'You are not authorized to view this request');
  }

  return attachDecryptedPickupCode(doc, isDonor || isNgo);
}

/**
 * Safe request approval with atomic conditional reservation + MongoDB transactions when supported.
 * Prevents over-allocation, duplicate approvals, and approving expired donations.
 */
async function approveRequest(donorId, requestId) {
  await donationService.syncExpiredDonations();

  const useTx = await supportsTransactions();
  if (useTx) {
    const session = await mongoose.startSession();
    try {
      let approvedResult = null;
      await session.withTransaction(async () => {
        approvedResult = await executeApproveLogic(donorId, requestId, session);
      });
      return approvedResult;
    } finally {
      await session.endSession();
    }
  }

  return executeApproveAtomicStandalone(donorId, requestId);
}

async function executeApproveLogic(donorId, requestId, session) {
  const now = new Date();
  const requestDoc = await DonationRequest.findById(requestId).session(session);
  if (!requestDoc) {
    throw new ApiError(404, 'Donation request not found');
  }

  if (requestDoc.donorId.toString() !== donorId.toString()) {
    throw new ApiError(403, 'You are not authorized to approve this request');
  }

  if (requestDoc.status !== 'Pending') {
    throw new ApiError(400, `Request cannot be approved because its status is "${requestDoc.status}"`);
  }

  const donation = await Donation.findOneAndUpdate(
    {
      _id: requestDoc.donationId,
      donorId,
      expiryDate: { $gt: now },
      status: { $in: ['Available', 'Partially Reserved'] },
      remainingQuantity: { $gte: requestDoc.requestedQuantity },
    },
    {
      $inc: {
        remainingQuantity: -requestDoc.requestedQuantity,
        reservedQuantity: requestDoc.requestedQuantity,
      },
    },
    { new: true, session }
  );

  if (!donation) {
    const checkDonation = await Donation.findById(requestDoc.donationId).session(session);
    if (!checkDonation) {
      throw new ApiError(404, 'Associated donation no longer exists');
    }
    if (new Date(checkDonation.expiryDate) <= now || checkDonation.status === 'Expired') {
      throw new ApiError(400, 'Cannot approve request because this donation has expired');
    }
    throw new ApiError(
      400,
      `Insufficient remaining quantity (${checkDonation.remainingQuantity} ${checkDonation.unit} available, ${requestDoc.requestedQuantity} requested)`
    );
  }

  donation.status = donation.remainingQuantity === 0 ? 'Reserved' : 'Partially Reserved';
  await donation.save({ session });

  const plainCode = generatePickupCode();
  requestDoc.status = 'Ready for Pickup';
  requestDoc.approvedQuantity = requestDoc.requestedQuantity;
  requestDoc.pickupCodeHash = hashPickupCode(plainCode, requestDoc._id.toString());
  requestDoc.pickupCodeEncrypted = encryptPickupCode(plainCode);
  await requestDoc.save({ session });

  await notificationService.createNotification(
    {
      userId: requestDoc.ngoId,
      title: 'Donation Request Approved & Ready for Pickup',
      message: `Your request for ${requestDoc.approvedQuantity} ${donation.unit} of "${donation.foodName}" is approved. Pickup code: ${plainCode}`,
      type: 'request_approved',
      relatedDonationId: donation._id,
      relatedRequestId: requestDoc._id,
    },
    session
  );

  const hydrated = await DonationRequest.findById(requestDoc._id)
    .select('+pickupCodeEncrypted')
    .populate('donationId', 'foodName category quantity remainingQuantity reservedQuantity unit expiryDate pickupAddress city status')
    .populate('ngoId', 'name email phone ngoProfile')
    .session(session);

  return attachDecryptedPickupCode(hydrated, true);
}

/**
 * Atomic conditional update strategy for standalone MongoDB instances (where multi-document transactions are unsupported).
 * First locks the request atomically (Pending -> Ready for Pickup), then atomically decrements donation quantity;
 * if donation update fails, immediately compensates by reverting the request back to Pending.
 */
async function executeApproveAtomicStandalone(donorId, requestId) {
  const now = new Date();
  const existing = await DonationRequest.findById(requestId);
  if (!existing) {
    throw new ApiError(404, 'Donation request not found');
  }
  if (existing.donorId.toString() !== donorId.toString()) {
    throw new ApiError(403, 'You are not authorized to approve this request');
  }

  const plainCode = generatePickupCode();
  const codeHash = hashPickupCode(plainCode, existing._id.toString());
  const codeEncrypted = encryptPickupCode(plainCode);

  const lockedRequest = await DonationRequest.findOneAndUpdate(
    {
      _id: requestId,
      donorId,
      status: 'Pending',
    },
    {
      $set: {
        status: 'Ready for Pickup',
        approvedQuantity: existing.requestedQuantity,
        pickupCodeHash: codeHash,
        pickupCodeEncrypted: codeEncrypted,
      },
    },
    { new: true }
  );

  if (!lockedRequest) {
    throw new ApiError(400, `Request has already been processed (current status: "${existing.status}")`);
  }

  const updatedDonation = await Donation.findOneAndUpdate(
    {
      _id: lockedRequest.donationId,
      donorId,
      expiryDate: { $gt: now },
      status: { $in: ['Available', 'Partially Reserved'] },
      remainingQuantity: { $gte: lockedRequest.requestedQuantity },
    },
    {
      $inc: {
        remainingQuantity: -lockedRequest.requestedQuantity,
        reservedQuantity: lockedRequest.requestedQuantity,
      },
    },
    { new: true }
  );

  if (!updatedDonation) {
    // Compensating rollback of the request lock
    await DonationRequest.updateOne(
      { _id: lockedRequest._id, status: 'Ready for Pickup' },
      {
        $set: {
          status: 'Pending',
          approvedQuantity: 0,
          pickupCodeHash: null,
          pickupCodeEncrypted: null,
        },
      }
    );

    const checkDonation = await Donation.findById(lockedRequest.donationId);
    if (!checkDonation) {
      throw new ApiError(404, 'Associated donation no longer exists');
    }
    if (new Date(checkDonation.expiryDate) <= now || checkDonation.status === 'Expired') {
      await Donation.updateOne({ _id: checkDonation._id }, { $set: { status: 'Expired' } });
      throw new ApiError(400, 'Cannot approve request because this donation has expired');
    }
    throw new ApiError(
      400,
      `Insufficient remaining quantity (${checkDonation.remainingQuantity} ${checkDonation.unit} available, ${lockedRequest.requestedQuantity} requested)`
    );
  }

  const nextStatus = updatedDonation.remainingQuantity === 0 ? 'Reserved' : 'Partially Reserved';
  if (updatedDonation.status !== nextStatus) {
    await Donation.updateOne({ _id: updatedDonation._id }, { $set: { status: nextStatus } });
  }

  await notificationService.createNotification({
    userId: lockedRequest.ngoId,
    title: 'Donation Request Approved & Ready for Pickup',
    message: `Your request for ${lockedRequest.approvedQuantity} ${updatedDonation.unit} of "${updatedDonation.foodName}" is approved. Pickup code: ${plainCode}`,
    type: 'request_approved',
    relatedDonationId: updatedDonation._id,
    relatedRequestId: lockedRequest._id,
  });

  const hydrated = await DonationRequest.findById(lockedRequest._id)
    .select('+pickupCodeEncrypted')
    .populate('donationId', 'foodName category quantity remainingQuantity reservedQuantity unit expiryDate pickupAddress city status')
    .populate('ngoId', 'name email phone ngoProfile');

  return attachDecryptedPickupCode(hydrated, true);
}

async function rejectRequest(donorId, requestId, rejectionReason = '') {
  const existing = await DonationRequest.findById(requestId);
  if (!existing) {
    throw new ApiError(404, 'Donation request not found');
  }
  if (existing.donorId.toString() !== donorId.toString()) {
    throw new ApiError(403, 'You are not authorized to reject this request');
  }

  const updated = await DonationRequest.findOneAndUpdate(
    { _id: requestId, donorId, status: 'Pending' },
    {
      $set: {
        status: 'Rejected',
        rejectionReason: rejectionReason || 'Request declined by donor',
      },
    },
    { new: true }
  )
    .populate('donationId', 'foodName unit')
    .populate('ngoId', 'name email phone ngoProfile');

  if (!updated) {
    throw new ApiError(400, `Cannot reject a request with status "${existing.status}"`);
  }

  await notificationService.createNotification({
    userId: updated.ngoId._id,
    title: 'Donation Request Rejected',
    message: `Your request for "${updated.donationId?.foodName || 'donation'}" was declined.${
      rejectionReason ? ` Reason: ${rejectionReason}` : ''
    }`,
    type: 'request_rejected',
    relatedDonationId: updated.donationId?._id,
    relatedRequestId: updated._id,
  });

  return updated;
}

async function cancelRequest(ngoId, requestId) {
  const existing = await DonationRequest.findById(requestId);
  if (!existing) {
    throw new ApiError(404, 'Donation request not found');
  }
  if (existing.ngoId.toString() !== ngoId.toString()) {
    throw new ApiError(403, 'You are not authorized to cancel this request');
  }

  const updated = await DonationRequest.findOneAndUpdate(
    { _id: requestId, ngoId, status: 'Pending' },
    { $set: { status: 'Cancelled' } },
    { new: true }
  ).populate('donationId', 'foodName unit');

  if (!updated) {
    throw new ApiError(
      400,
      `Only pending requests can be cancelled (current status: "${existing.status}")`
    );
  }

  await notificationService.createNotification({
    userId: updated.donorId,
    title: 'Request Cancelled by NGO',
    message: `An NGO cancelled its pending request for "${updated.donationId?.foodName || 'donation'}".`,
    type: 'request_cancelled',
    relatedDonationId: updated.donationId?._id,
    relatedRequestId: updated._id,
  });

  return updated;
}

async function verifyPickup(ngoId, requestId, pickupCode) {
  const requestDoc = await DonationRequest.findById(requestId).select(
    '+pickupCodeHash +pickupCodeEncrypted'
  );

  if (!requestDoc) {
    throw new ApiError(404, 'Donation request not found');
  }

  if (requestDoc.ngoId.toString() !== ngoId.toString()) {
    throw new ApiError(403, 'You are not authorized to verify pickup for this request');
  }

  if (!['Approved', 'Ready for Pickup'].includes(requestDoc.status)) {
    throw new ApiError(
      400,
      `Pickup cannot be verified when request status is "${requestDoc.status}"`
    );
  }

  if (!requestDoc.pickupCodeHash) {
    throw new ApiError(400, 'Pickup verification code has already been used or is unavailable');
  }

  const isValid = verifyPickupCodeHash(
    pickupCode,
    requestDoc._id.toString(),
    requestDoc.pickupCodeHash
  );

  if (!isValid) {
    throw new ApiError(400, 'Invalid pickup verification code. Please check with the donor.');
  }

  const completedAt = new Date();
  const completedReq = await DonationRequest.findOneAndUpdate(
    {
      _id: requestId,
      ngoId,
      status: { $in: ['Approved', 'Ready for Pickup'] },
      pickupCodeHash: requestDoc.pickupCodeHash,
    },
    {
      $set: {
        status: 'Completed',
        pickupCompletedAt: completedAt,
        pickupCodeHash: null,
        pickupCodeEncrypted: null,
      },
    },
    { new: true }
  );

  if (!completedReq) {
    throw new ApiError(400, 'Pickup has already been verified');
  }

  const qty = completedReq.approvedQuantity || completedReq.requestedQuantity;
  const donation = await Donation.findOneAndUpdate(
    { _id: completedReq.donationId },
    {
      $inc: {
        reservedQuantity: -qty,
        completedQuantity: qty,
      },
    },
    { new: true }
  );

  if (donation) {
    if (donation.reservedQuantity < 0) donation.reservedQuantity = 0;
    if (donation.remainingQuantity === 0 && donation.reservedQuantity === 0) {
      donation.status = 'Completed';
    } else if (donation.remainingQuantity > 0 && donation.reservedQuantity === 0) {
      donation.status = 'Available';
    } else if (donation.remainingQuantity > 0) {
      donation.status = 'Partially Reserved';
    }
    await donation.save();

    await Promise.all([
      notificationService.createNotification({
        userId: completedReq.donorId,
        title: 'Pickup Completed Successfully',
        message: `${qty} ${donation.unit} of "${donation.foodName}" has been verified and collected.`,
        type: 'pickup_completed',
        relatedDonationId: donation._id,
        relatedRequestId: completedReq._id,
      }),
      notificationService.createNotification({
        userId: completedReq.ngoId,
        title: 'Pickup Verified & Completed',
        message: `Thank you! Pickup of ${qty} ${donation.unit} of "${donation.foodName}" is complete.`,
        type: 'pickup_completed',
        relatedDonationId: donation._id,
        relatedRequestId: completedReq._id,
      }),
    ]);
  }

  return DonationRequest.findById(completedReq._id)
    .populate('donationId', 'foodName category quantity remainingQuantity completedQuantity unit expiryDate pickupAddress city status')
    .populate('donorId', 'name email phone donorProfile');
}

module.exports = {
  createRequest,
  getMyRequests,
  getReceivedRequests,
  getRequestById,
  approveRequest,
  rejectRequest,
  cancelRequest,
  verifyPickup,
};
