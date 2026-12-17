const Donation = require('../models/Donation');
const DonationRequest = require('../models/DonationRequest');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const donationService = require('./donationService');

async function getPublicImpactStats() {
  await donationService.syncExpiredDonations();

  const [
    totalDonations,
    completedDonations,
    registeredDonors,
    partnerNgos,
    completedReqAgg,
  ] = await Promise.all([
    Donation.countDocuments({ status: { $ne: 'Removed' } }),
    Donation.countDocuments({ status: 'Completed' }),
    User.countDocuments({ role: 'donor', accountStatus: 'active' }),
    User.countDocuments({ role: 'ngo', accountStatus: 'active' }),
    DonationRequest.aggregate([
      { $match: { status: 'Completed' } },
      {
        $group: {
          _id: null,
          mealsRedistributed: { $sum: '$approvedQuantity' },
          totalBeneficiariesServed: { $sum: '$beneficiaryCount' },
          completedPickups: { $sum: 1 },
        },
      },
    ]),
  ]);

  const agg = completedReqAgg[0] || {
    mealsRedistributed: 0,
    totalBeneficiariesServed: 0,
    completedPickups: 0,
  };

  return {
    totalDonations,
    completedDonations,
    mealsRedistributed: agg.mealsRedistributed,
    totalBeneficiariesServed: agg.totalBeneficiariesServed,
    completedPickups: agg.completedPickups,
    registeredDonors,
    partnerNgos,
  };
}

async function getDonorDashboard(donorId) {
  await donationService.syncExpiredDonations();

  const [
    totalDonations,
    availableDonations,
    completedDonations,
    pendingRequests,
    mealsAgg,
    recentDonations,
    recentRequests,
    statusAgg,
  ] = await Promise.all([
    Donation.countDocuments({ donorId }),
    Donation.countDocuments({
      donorId,
      status: { $in: ['Available', 'Partially Reserved'] },
      expiryDate: { $gt: new Date() },
    }),
    Donation.countDocuments({ donorId, status: 'Completed' }),
    DonationRequest.countDocuments({ donorId, status: 'Pending' }),
    DonationRequest.aggregate([
      { $match: { donorId, status: 'Completed' } },
      { $group: { _id: null, totalMeals: { $sum: '$approvedQuantity' } } },
    ]),
    Donation.find({ donorId }).sort({ createdAt: -1 }).limit(5),
    DonationRequest.find({ donorId })
      .populate('donationId', 'foodName unit')
      .populate('ngoId', 'name ngoProfile')
      .sort({ createdAt: -1 })
      .limit(5),
    Donation.aggregate([
      { $match: { donorId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  return {
    stats: {
      totalDonations,
      availableDonations,
      pendingRequests,
      completedDonations,
      totalMealsDonated: mealsAgg[0]?.totalMeals || 0,
    },
    recentDonations,
    recentRequests,
    statusOverview: statusAgg.map((item) => ({ status: item._id, count: item.count })),
  };
}

async function getNgoDashboard(ngoUser) {
  await donationService.syncExpiredDonations();
  const ngoId = ngoUser._id;
  const now = new Date();

  const [
    availableDonationsCount,
    totalRequests,
    approvedRequests,
    completedPickups,
    mealsAgg,
    recentRequests,
    statusAgg,
    recommendedDonations,
    nearbyDonations,
  ] = await Promise.all([
    Donation.countDocuments({
      status: { $in: ['Available', 'Partially Reserved'] },
      remainingQuantity: { $gt: 0 },
      expiryDate: { $gt: now },
    }),
    DonationRequest.countDocuments({ ngoId }),
    DonationRequest.countDocuments({
      ngoId,
      status: { $in: ['Approved', 'Ready for Pickup'] },
    }),
    DonationRequest.countDocuments({ ngoId, status: 'Completed' }),
    DonationRequest.aggregate([
      { $match: { ngoId, status: 'Completed' } },
      { $group: { _id: null, totalMeals: { $sum: '$approvedQuantity' } } },
    ]),
    DonationRequest.find({ ngoId })
      .populate('donationId', 'foodName unit expiryDate city')
      .populate('donorId', 'name donorProfile')
      .sort({ createdAt: -1 })
      .limit(5),
    DonationRequest.aggregate([
      { $match: { ngoId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    donationService.getRecommendedDonations(ngoUser, 4),
    Donation.find({
      status: { $in: ['Available', 'Partially Reserved'] },
      remainingQuantity: { $gt: 0 },
      expiryDate: { $gt: now },
    })
      .populate('donorId', 'name donorProfile')
      .sort({ expiryDate: 1 })
      .limit(4),
  ]);

  return {
    stats: {
      availableDonations: availableDonationsCount,
      totalRequests,
      approvedRequests,
      completedPickups,
      totalMealsReceived: mealsAgg[0]?.totalMeals || 0,
    },
    recentRequests,
    nearbyDonations,
    recommendedDonations,
    requestStatusSummary: statusAgg.map((item) => ({ status: item._id, count: item.count })),
  };
}

async function getAdminDashboard() {
  await donationService.syncExpiredDonations();
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    totalDonors,
    totalNgos,
    totalDonations,
    availableDonations,
    completedDonations,
    pendingRequests,
    mealsAgg,
    activityAgg,
    categoryAgg,
    monthlyAgg,
    requestStatusAgg,
    donationStatusAgg,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'donor' }),
    User.countDocuments({ role: 'ngo' }),
    Donation.countDocuments({ status: { $ne: 'Removed' } }),
    Donation.countDocuments({
      status: { $in: ['Available', 'Partially Reserved'] },
      expiryDate: { $gt: now },
    }),
    Donation.countDocuments({ status: 'Completed' }),
    DonationRequest.countDocuments({ status: 'Pending' }),
    DonationRequest.aggregate([
      { $match: { status: 'Completed' } },
      { $group: { _id: null, totalMeals: { $sum: '$approvedQuantity' } } },
    ]),
    Donation.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo }, status: { $ne: 'Removed' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          donations: { $sum: 1 },
          quantity: { $sum: '$quantity' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Donation.aggregate([
      { $match: { status: { $ne: 'Removed' } } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          quantity: { $sum: '$quantity' },
        },
      },
      { $sort: { count: -1 } },
    ]),
    Donation.aggregate([
      { $match: { status: { $ne: 'Removed' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          donations: { $sum: 1 },
          quantity: { $sum: '$quantity' },
          completedQuantity: { $sum: '$completedQuantity' },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    DonationRequest.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Donation.aggregate([
      { $match: { status: { $ne: 'Removed' } } },
      { $group: { _id: '$status', count: { $sum: 1 }, quantity: { $sum: '$quantity' } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const completionRate =
    totalDonations > 0 ? Math.round((completedDonations / totalDonations) * 100) : 0;

  return {
    stats: {
      totalUsers,
      totalDonors,
      totalNgos,
      totalDonations,
      availableDonations,
      completedDonations,
      pendingRequests,
      totalMealsRedistributed: mealsAgg[0]?.totalMeals || 0,
      completionRate,
    },
    charts: {
      donationActivity: activityAgg.map((a) => ({
        date: a._id,
        donations: a.donations,
        quantity: a.quantity,
      })),
      categoryDistribution: categoryAgg.map((c) => ({
        category: c._id,
        count: c.count,
        quantity: c.quantity,
      })),
      monthlyDonations: monthlyAgg.map((m) => ({
        month: m._id,
        donations: m.donations,
        quantity: m.quantity,
        redistributed: m.completedQuantity,
      })),
      requestStatus: requestStatusAgg.map((r) => ({
        status: r._id,
        count: r.count,
      })),
      donationCompletionStats: donationStatusAgg.map((d) => ({
        status: d._id,
        count: d.count,
        quantity: d.quantity,
      })),
    },
  };
}

async function getAdminAnalytics(query = {}) {
  const donationMatch = { status: { $ne: 'Removed' } };
  const requestMatch = { status: 'Completed' };

  if (query.startDate || query.endDate) {
    donationMatch.createdAt = {};
    requestMatch.pickupCompletedAt = {};
    if (query.startDate) {
      const start = new Date(query.startDate);
      if (Number.isNaN(start.getTime())) {
        throw new ApiError(400, 'Invalid startDate format');
      }
      donationMatch.createdAt.$gte = start;
      requestMatch.pickupCompletedAt.$gte = start;
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      if (Number.isNaN(end.getTime())) {
        throw new ApiError(400, 'Invalid endDate format');
      }
      end.setHours(23, 59, 59, 999);
      donationMatch.createdAt.$lte = end;
      requestMatch.pickupCompletedAt.$lte = end;
    }
  }

  const [
    donationSummary,
    completedDonationCount,
    redistributedAgg,
    topCategories,
    monthlyTrends,
    activeDonors,
    activeNgos,
    donationStatusBreakdown,
  ] = await Promise.all([
    Donation.aggregate([
      { $match: donationMatch },
      {
        $group: {
          _id: null,
          totalDonations: { $sum: 1 },
          totalQuantityDonated: { $sum: '$quantity' },
        },
      },
    ]),
    Donation.countDocuments({ ...donationMatch, status: 'Completed' }),
    DonationRequest.aggregate([
      { $match: requestMatch },
      {
        $group: {
          _id: null,
          totalMealsRedistributed: { $sum: '$approvedQuantity' },
          completedPickups: { $sum: 1 },
        },
      },
    ]),
    Donation.aggregate([
      { $match: donationMatch },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
        },
      },
      { $sort: { totalQuantity: -1 } },
    ]),
    Donation.aggregate([
      { $match: donationMatch },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          donations: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          redistributedQuantity: { $sum: '$completedQuantity' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Donation.distinct('donorId', donationMatch),
    DonationRequest.distinct('ngoId', requestMatch),
    Donation.aggregate([
      { $match: donationMatch },
      { $group: { _id: '$status', count: { $sum: 1 }, totalQuantity: { $sum: '$quantity' } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const totalDons = donationSummary[0]?.totalDonations || 0;
  const completionRate = totalDons > 0 ? Math.round((completedDonationCount / totalDons) * 100) : 0;

  return {
    summary: {
      totalDonations: totalDons,
      totalQuantityDonated: donationSummary[0]?.totalQuantityDonated || 0,
      completedDonations: completedDonationCount,
      completionRate,
      totalMealsRedistributed: redistributedAgg[0]?.totalMealsRedistributed || 0,
      completedPickups: redistributedAgg[0]?.completedPickups || 0,
      activeDonorsCount: activeDonors.length,
      activeNgosCount: activeNgos.length,
    },
    topCategories: topCategories.map((c) => ({
      category: c._id,
      count: c.count,
      totalQuantity: c.totalQuantity,
    })),
    monthlyTrends: monthlyTrends.map((m) => ({
      month: m._id,
      donations: m.donations,
      totalQuantity: m.totalQuantity,
      redistributedQuantity: m.redistributedQuantity,
    })),
    donationCompletionStats: donationStatusBreakdown.map((s) => ({
      status: s._id,
      count: s.count,
      totalQuantity: s.totalQuantity,
    })),
  };
}

module.exports = {
  getPublicImpactStats,
  getDonorDashboard,
  getNgoDashboard,
  getAdminDashboard,
  getAdminAnalytics,
};
