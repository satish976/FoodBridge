const Donation = require('../models/Donation');
const DonationRequest = require('../models/DonationRequest');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const notificationService = require('./notificationService');

async function syncExpiredDonations() {
  const now = new Date();
  await Donation.updateMany(
    {
      status: { $in: ['Available', 'Partially Reserved'] },
      expiryDate: { $lte: now },
    },
    { $set: { status: 'Expired' } }
  );
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function createDonation(donorId, payload, file = null) {
  const quantity = Number(payload.quantity);
  const prepDate = new Date(payload.preparationDate);
  const expiryDate = new Date(payload.expiryDate);

  if (Number.isNaN(prepDate.getTime()) || Number.isNaN(expiryDate.getTime())) {
    throw new ApiError(400, 'Invalid preparation or expiry date');
  }
  if (expiryDate <= prepDate) {
    throw new ApiError(400, 'Expiry date and time must be after preparation date and time');
  }
  if (expiryDate <= new Date()) {
    throw new ApiError(400, 'Expired food cannot be published');
  }

  const imagePath = file ? `/uploads/${file.filename}` : payload.image || '';

  const donation = await Donation.create({
    donorId,
    foodName: payload.foodName,
    category: payload.category,
    description: payload.description || '',
    quantity,
    remainingQuantity: quantity,
    reservedQuantity: 0,
    completedQuantity: 0,
    unit: payload.unit,
    preparationDate: prepDate,
    expiryDate,
    pickupAddress: payload.pickupAddress,
    city: payload.city,
    state: payload.state,
    pincode: payload.pincode,
    storageInstructions: payload.storageInstructions || '',
    image: imagePath,
    status: 'Available',
  });

  return donation.populate('donorId', 'name email phone donorProfile');
}

async function listDonations(query = {}) {
  await syncExpiredDonations();

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 12));
  const skip = (page - 1) * limit;
  const now = new Date();

  const filter = {
    status: { $in: ['Available', 'Partially Reserved'] },
    remainingQuantity: { $gt: 0 },
    expiryDate: { $gt: now },
  };

  if (query.category && query.category !== 'All') {
    filter.category = query.category;
  }

  if (query.city && query.city !== 'All') {
    filter.city = new RegExp(escapeRegex(query.city.trim()), 'i');
  }

  if (query.availability && ['Available', 'Partially Reserved'].includes(query.availability)) {
    filter.status = query.availability;
  }

  if (query.minQuantity) {
    const minQty = Number(query.minQuantity);
    if (!Number.isNaN(minQty) && minQty > 0) {
      filter.remainingQuantity = { $gte: minQty };
    }
  }

  if (query.expiryWindow === '6h') {
    filter.expiryDate = { $gt: now, $lte: new Date(now.getTime() + 6 * 60 * 60 * 1000) };
  } else if (query.expiryWindow === '24h') {
    filter.expiryDate = { $gt: now, $lte: new Date(now.getTime() + 24 * 60 * 60 * 1000) };
  }

  if (query.search && query.search.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    const matchingDonors = await User.find({
      role: 'donor',
      $or: [{ name: regex }, { 'donorProfile.organizationName': regex }],
    }).select('_id');
    const donorIds = matchingDonors.map((d) => d._id);

    filter.$or = [
      { foodName: regex },
      { description: regex },
      { city: regex },
      ...(donorIds.length ? [{ donorId: { $in: donorIds } }] : []),
    ];
  }

  let sortOption = { createdAt: -1 };
  if (query.sort === 'expiring_soon') {
    sortOption = { expiryDate: 1 };
  } else if (query.sort === 'highest_quantity') {
    sortOption = { remainingQuantity: -1, createdAt: -1 };
  }

  const [donations, total] = await Promise.all([
    Donation.find(filter)
      .populate('donorId', 'name email phone donorProfile')
      .sort(sortOption)
      .skip(skip)
      .limit(limit),
    Donation.countDocuments(filter),
  ]);

  return {
    donations,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  };
}

async function getRecommendedDonations(ngoUser, limit = 6) {
  await syncExpiredDonations();
  const now = new Date();

  const eligible = await Donation.find({
    status: { $in: ['Available', 'Partially Reserved'] },
    remainingQuantity: { $gt: 0 },
    expiryDate: { $gt: now },
  })
    .populate('donorId', 'name email phone donorProfile')
    .limit(50);

  const ngoLocation = (ngoUser?.ngoProfile?.location || '').trim().toLowerCase();
  const ngoAddress = (ngoUser?.ngoProfile?.address || '').trim().toLowerCase();

  const scored = eligible.map((donation) => {
    let score = 0;
    const matchReasons = [];

    const donationCity = (donation.city || '').trim().toLowerCase();
    const donationAddress = (donation.pickupAddress || '').trim().toLowerCase();

    if (ngoLocation && donationCity && (donationCity.includes(ngoLocation) || ngoLocation.includes(donationCity))) {
      score += 40;
      matchReasons.push(`Matches your area (${donation.city})`);
    } else if (ngoLocation && donationAddress.includes(ngoLocation)) {
      score += 30;
      matchReasons.push(`Near ${ngoUser.ngoProfile.location}`);
    } else if (ngoAddress && donationCity && ngoAddress.includes(donationCity)) {
      score += 20;
      matchReasons.push(`Accessible from ${donation.city}`);
    }

    const hoursRemaining = (new Date(donation.expiryDate).getTime() - now.getTime()) / (1000 * 60 * 60);
    if (hoursRemaining <= 6) {
      score += 30;
      matchReasons.push('Urgent pickup (< 6h remaining)');
    } else if (hoursRemaining <= 24) {
      score += 22;
      matchReasons.push('Expiring within 24 hours');
    } else {
      score += 8;
    }

    if (['Cooked Meals', 'Fruits', 'Vegetables'].includes(donation.category)) {
      score += 15;
      matchReasons.push(`High-demand category (${donation.category})`);
    } else {
      score += 8;
    }

    if (donation.remainingQuantity >= 20) {
      score += 15;
      matchReasons.push(`Large batch (${donation.remainingQuantity} ${donation.unit})`);
    } else if (donation.remainingQuantity >= 10) {
      score += 10;
    }

    if (matchReasons.length === 0) {
      matchReasons.push('Available for immediate request');
    }

    return {
      donation,
      matchScore: score,
      matchReasons,
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);
  return scored.slice(0, limit);
}

async function getMyDonations(donorId, query = {}) {
  await syncExpiredDonations();

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = { donorId };

  if (query.status && query.status !== 'All') {
    if (query.status === 'history') {
      filter.status = { $in: ['Completed', 'Cancelled', 'Expired', 'Removed'] };
    } else {
      filter.status = query.status;
    }
  }

  if (query.category && query.category !== 'All') {
    filter.category = query.category;
  }

  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) {
      const start = new Date(query.startDate);
      if (Number.isNaN(start.getTime())) {
        throw new ApiError(400, 'Invalid startDate format');
      }
      filter.createdAt.$gte = start;
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      if (Number.isNaN(end.getTime())) {
        throw new ApiError(400, 'Invalid endDate format');
      }
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const [donations, total] = await Promise.all([
    Donation.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean({ virtuals: true }),
    Donation.countDocuments(filter),
  ]);

  const donationIds = donations.map((d) => d._id);
  const requestStats = await DonationRequest.aggregate([
    { $match: { donationId: { $in: donationIds } } },
    {
      $group: {
        _id: '$donationId',
        totalRequests: { $sum: 1 },
        pendingRequests: {
          $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] },
        },
        completedRequests: {
          $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
        },
      },
    },
  ]);

  const statsMap = new Map(requestStats.map((s) => [s._id.toString(), s]));
  const enriched = donations.map((d) => {
    const st = statsMap.get(d._id.toString()) || {
      totalRequests: 0,
      pendingRequests: 0,
      completedRequests: 0,
    };
    const now = Date.now();
    const diffHours = (new Date(d.expiryDate).getTime() - now) / (1000 * 60 * 60);
    const urgencyLevel =
      diffHours <= 0 ? 'expired' : diffHours < 6 ? 'red' : diffHours < 24 ? 'orange' : 'green';
    return {
      ...d,
      urgencyLevel,
      requestCount: st.totalRequests,
      pendingRequestCount: st.pendingRequests,
      completedRequestCount: st.completedRequests,
    };
  });

  return {
    donations: enriched,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  };
}

async function getDonationById(donationId, currentUser = null) {
  await syncExpiredDonations();

  const donation = await Donation.findById(donationId).populate(
    'donorId',
    'name email phone donorProfile'
  );

  if (!donation) {
    throw new ApiError(404, 'Donation listing not found');
  }

  let existingActiveRequest = null;
  if (currentUser && currentUser.role === 'ngo') {
    existingActiveRequest = await DonationRequest.findOne({
      donationId: donation._id,
      ngoId: currentUser._id,
      status: { $in: ['Pending', 'Approved', 'Ready for Pickup'] },
    }).select('_id status requestedQuantity createdAt');
  }

  const requestCount = await DonationRequest.countDocuments({ donationId: donation._id });

  return {
    donation,
    requestCount,
    existingActiveRequest,
  };
}

async function updateDonation(donorId, donationId, payload, file = null) {
  await syncExpiredDonations();

  const donation = await Donation.findById(donationId);
  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  if (donation.donorId.toString() !== donorId.toString()) {
    throw new ApiError(403, 'You are not authorized to edit this donation');
  }

  if (['Completed', 'Cancelled', 'Removed', 'Expired'].includes(donation.status)) {
    throw new ApiError(400, `Cannot edit a donation with status "${donation.status}"`);
  }

  const nextPrep = payload.preparationDate ? new Date(payload.preparationDate) : donation.preparationDate;
  const nextExpiry = payload.expiryDate ? new Date(payload.expiryDate) : donation.expiryDate;

  if (Number.isNaN(nextPrep.getTime()) || Number.isNaN(nextExpiry.getTime())) {
    throw new ApiError(400, 'Invalid preparation or expiry date');
  }

  if (nextExpiry <= nextPrep) {
    throw new ApiError(400, 'Expiry date and time must be after preparation date and time');
  }

  if (nextExpiry <= new Date()) {
    throw new ApiError(400, 'Expiry date and time must be in the future');
  }

  if (payload.quantity !== undefined) {
    const newQty = Number(payload.quantity);
    if (Number.isNaN(newQty) || newQty <= 0) {
      throw new ApiError(400, 'Quantity must be greater than zero');
    }
    const allocated = donation.reservedQuantity + donation.completedQuantity;
    if (newQty < allocated) {
      throw new ApiError(
        400,
        `Quantity cannot be reduced below already reserved/completed quantity (${allocated} ${donation.unit})`
      );
    }
    donation.quantity = newQty;
    donation.remainingQuantity = newQty - allocated;
    if (donation.remainingQuantity === 0 && donation.reservedQuantity > 0) {
      donation.status = 'Reserved';
    } else if (donation.reservedQuantity > 0 || donation.completedQuantity > 0) {
      donation.status = 'Partially Reserved';
    } else {
      donation.status = 'Available';
    }
  }

  const editableFields = [
    'foodName',
    'category',
    'description',
    'unit',
    'pickupAddress',
    'city',
    'state',
    'pincode',
    'storageInstructions',
  ];

  for (const field of editableFields) {
    if (payload[field] !== undefined) {
      donation[field] = payload[field];
    }
  }

  donation.preparationDate = nextPrep;
  donation.expiryDate = nextExpiry;

  if (file) {
    donation.image = `/uploads/${file.filename}`;
  }

  await donation.save();
  return donation.populate('donorId', 'name email phone donorProfile');
}

async function deleteDonation(donorId, donationId) {
  const donation = await Donation.findById(donationId);
  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  if (donation.donorId.toString() !== donorId.toString()) {
    throw new ApiError(403, 'You are not authorized to delete this donation');
  }

  const [completedCount, activeApprovedCount] = await Promise.all([
    DonationRequest.countDocuments({ donationId, status: 'Completed' }),
    DonationRequest.countDocuments({
      donationId,
      status: { $in: ['Approved', 'Ready for Pickup'] },
    }),
  ]);

  if (completedCount > 0 || donation.status === 'Completed' || donation.completedQuantity > 0) {
    throw new ApiError(400, 'Donations with completed transactions cannot be deleted');
  }

  if (activeApprovedCount > 0) {
    throw new ApiError(
      400,
      'Cannot delete a donation that has approved requests awaiting pickup'
    );
  }

  const pendingRequests = await DonationRequest.find({ donationId, status: 'Pending' });

  if (pendingRequests.length > 0) {
    await DonationRequest.updateMany(
      { donationId, status: 'Pending' },
      {
        $set: {
          status: 'Cancelled',
          rejectionReason: 'Donation was cancelled by the donor',
        },
      }
    );

    await Promise.all(
      pendingRequests.map((reqDoc) =>
        notificationService.createNotification({
          userId: reqDoc.ngoId,
          title: 'Donation Cancelled',
          message: `The donation "${donation.foodName}" was cancelled by the donor.`,
          type: 'donation_update',
          relatedDonationId: donation._id,
          relatedRequestId: reqDoc._id,
        })
      )
    );
  }

  await Donation.deleteOne({ _id: donationId });
  return { deletedId: donationId };
}

module.exports = {
  syncExpiredDonations,
  createDonation,
  listDonations,
  getRecommendedDonations,
  getMyDonations,
  getDonationById,
  updateDonation,
  deleteDonation,
};
