const User = require('../models/User');
const Donation = require('../models/Donation');
const DonationRequest = require('../models/DonationRequest');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const analyticsService = require('../services/analyticsService');
const auditService = require('../services/auditService');
const donationService = require('../services/donationService');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getDashboard(_req, res, next) {
  try {
    const data = await analyticsService.getAdminDashboard();
    return sendSuccess(res, 200, 'Admin dashboard retrieved successfully', data);
  } catch (err) {
    return next(err);
  }
}

async function getUsers(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role && ['donor', 'ngo', 'admin'].includes(req.query.role)) {
      filter.role = req.query.role;
    }
    if (req.query.accountStatus && ['active', 'inactive'].includes(req.query.accountStatus)) {
      filter.accountStatus = req.query.accountStatus;
    }
    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { 'donorProfile.organizationName': regex },
        { 'ngoProfile.organizationName': regex },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Users retrieved successfully', {
      users,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    });
  } catch (err) {
    return next(err);
  }
}

async function getUserById(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    return sendSuccess(res, 200, 'User details retrieved', { user });
  } catch (err) {
    return next(err);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const { accountStatus } = req.body;
    if (!['active', 'inactive'].includes(accountStatus)) {
      throw new ApiError(400, 'Account status must be "active" or "inactive"');
    }

    if (req.params.id === req.user._id.toString() && accountStatus === 'inactive') {
      throw new ApiError(400, 'Administrators cannot deactivate their own account');
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    // Protect the last active administrator account from accidental deactivation
    if (user.role === 'admin' && accountStatus === 'inactive') {
      const otherActiveAdmins = await User.countDocuments({
        role: 'admin',
        accountStatus: 'active',
        _id: { $ne: user._id },
      });
      if (otherActiveAdmins === 0) {
        throw new ApiError(400, 'Cannot deactivate the last active administrator account');
      }
    }

    const previousStatus = user.accountStatus;
    user.accountStatus = accountStatus;
    await user.save();

    await auditService.logAudit({
      performedBy: req.user._id,
      action: accountStatus === 'active' ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      targetType: 'User',
      targetId: user._id,
      description: `Changed account status for ${user.email} from ${previousStatus} to ${accountStatus}`,
      metadata: { previousStatus, newStatus: accountStatus },
    });

    return sendSuccess(
      res,
      200,
      `User account ${accountStatus === 'active' ? 'activated' : 'deactivated'} successfully`,
      { user }
    );
  } catch (err) {
    return next(err);
  }
}

async function getDonors(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = { role: 'donor' };
    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { 'donorProfile.organizationName': regex },
        { 'donorProfile.location': regex },
      ];
    }

    const [donors, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    const donorIds = donors.map((d) => d._id);

    const stats = await Donation.aggregate([
      { $match: { donorId: { $in: donorIds }, status: { $ne: 'Removed' } } },
      {
        $group: {
          _id: '$donorId',
          totalDonations: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          completedQuantity: { $sum: '$completedQuantity' },
          completedDonations: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
          activeDonations: {
            $sum: {
              $cond: [{ $in: ['$status', ['Available', 'Partially Reserved']] }, 1, 0],
            },
          },
        },
      },
    ]);

    const statsMap = new Map(stats.map((s) => [s._id.toString(), s]));
    const enriched = donors.map((d) => {
      const s = statsMap.get(d._id.toString()) || {
        totalDonations: 0,
        totalQuantity: 0,
        completedQuantity: 0,
        completedDonations: 0,
        activeDonations: 0,
      };
      delete d.password;
      return { ...d, stats: s };
    });

    return sendSuccess(res, 200, 'Donors retrieved successfully', {
      donors: enriched,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    });
  } catch (err) {
    return next(err);
  }
}

async function getDonorDetails(req, res, next) {
  try {
    const donor = await User.findOne({ _id: req.params.id, role: 'donor' });
    if (!donor) {
      throw new ApiError(404, 'Donor account not found');
    }

    const [donations, statsAgg] = await Promise.all([
      Donation.find({ donorId: donor._id }).sort({ createdAt: -1 }).limit(50),
      Donation.aggregate([
        { $match: { donorId: donor._id, status: { $ne: 'Removed' } } },
        {
          $group: {
            _id: null,
            totalDonations: { $sum: 1 },
            totalQuantity: { $sum: '$quantity' },
            completedQuantity: { $sum: '$completedQuantity' },
            completedDonations: {
              $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
            },
            activeDonations: {
              $sum: {
                $cond: [{ $in: ['$status', ['Available', 'Partially Reserved']] }, 1, 0],
              },
            },
          },
        },
      ]),
    ]);

    const stats = statsAgg[0] || {
      totalDonations: 0,
      totalQuantity: 0,
      completedQuantity: 0,
      completedDonations: 0,
      activeDonations: 0,
    };

    return sendSuccess(res, 200, 'Donor details retrieved successfully', {
      donor,
      stats,
      donations,
    });
  } catch (err) {
    return next(err);
  }
}

async function getNgos(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = { role: 'ngo' };
    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { 'ngoProfile.organizationName': regex },
        { 'ngoProfile.location': regex },
      ];
    }

    const [ngos, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    const ngoIds = ngos.map((n) => n._id);

    const stats = await DonationRequest.aggregate([
      { $match: { ngoId: { $in: ngoIds } } },
      {
        $group: {
          _id: '$ngoId',
          totalRequests: { $sum: 1 },
          pendingRequests: {
            $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] },
          },
          approvedRequests: {
            $sum: { $cond: [{ $in: ['$status', ['Approved', 'Ready for Pickup']] }, 1, 0] },
          },
          completedPickups: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
          totalMealsReceived: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$approvedQuantity', 0] },
          },
        },
      },
    ]);

    const statsMap = new Map(stats.map((s) => [s._id.toString(), s]));
    const enriched = ngos.map((n) => {
      const s = statsMap.get(n._id.toString()) || {
        totalRequests: 0,
        pendingRequests: 0,
        approvedRequests: 0,
        completedPickups: 0,
        totalMealsReceived: 0,
      };
      delete n.password;
      return { ...n, stats: s };
    });

    return sendSuccess(res, 200, 'NGOs retrieved successfully', {
      ngos: enriched,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    });
  } catch (err) {
    return next(err);
  }
}

async function getNgoDetails(req, res, next) {
  try {
    const ngo = await User.findOne({ _id: req.params.id, role: 'ngo' });
    if (!ngo) {
      throw new ApiError(404, 'NGO account not found');
    }

    const [requests, statsAgg] = await Promise.all([
      DonationRequest.find({ ngoId: ngo._id })
        .populate('donationId', 'foodName category quantity unit city expiryDate status')
        .populate('donorId', 'name email phone donorProfile')
        .sort({ createdAt: -1 })
        .limit(50),
      DonationRequest.aggregate([
        { $match: { ngoId: ngo._id } },
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            pendingRequests: {
              $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] },
            },
            approvedRequests: {
              $sum: { $cond: [{ $in: ['$status', ['Approved', 'Ready for Pickup']] }, 1, 0] },
            },
            rejectedRequests: {
              $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] },
            },
            completedPickups: {
              $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
            },
            totalMealsReceived: {
              $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$approvedQuantity', 0] },
            },
          },
        },
      ]),
    ]);

    const stats = statsAgg[0] || {
      totalRequests: 0,
      pendingRequests: 0,
      approvedRequests: 0,
      rejectedRequests: 0,
      completedPickups: 0,
      totalMealsReceived: 0,
    };

    return sendSuccess(res, 200, 'NGO details retrieved successfully', {
      ngo,
      stats,
      requests,
    });
  } catch (err) {
    return next(err);
  }
}

async function getAllDonations(req, res, next) {
  try {
    await donationService.syncExpiredDonations();

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.category && req.query.category !== 'All') {
      filter.category = req.query.category;
    }
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }
    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [{ foodName: regex }, { city: regex }, { pickupAddress: regex }];
    }

    const [donations, total] = await Promise.all([
      Donation.find(filter)
        .populate('donorId', 'name email phone donorProfile')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Donation.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'All donations retrieved successfully', {
      donations,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    });
  } catch (err) {
    return next(err);
  }
}

async function removeDonationListing(req, res, next) {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      throw new ApiError(404, 'Donation not found');
    }

    const completedCount = await DonationRequest.countDocuments({
      donationId: donation._id,
      status: 'Completed',
    });

    if (completedCount > 0 || donation.status === 'Completed' || donation.completedQuantity > 0) {
      throw new ApiError(
        400,
        'Donations with completed transaction records cannot be removed or altered'
      );
    }

    const reason = req.body?.reason || 'Removed by platform administrator';
    donation.status = 'Removed';
    await donation.save();

    await DonationRequest.updateMany(
      { donationId: donation._id, status: { $in: ['Pending', 'Approved', 'Ready for Pickup'] } },
      { $set: { status: 'Cancelled', rejectionReason: reason } }
    );

    await auditService.logAudit({
      performedBy: req.user._id,
      action: 'DONATION_REMOVED',
      targetType: 'Donation',
      targetId: donation._id,
      description: `Removed donation listing "${donation.foodName}". Reason: ${reason}`,
      metadata: { reason, foodName: donation.foodName },
    });

    return sendSuccess(res, 200, 'Donation listing removed and logged', { donation });
  } catch (err) {
    return next(err);
  }
}

async function getAllRequests(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }

    const [requests, total] = await Promise.all([
      DonationRequest.find(filter)
        .populate('donationId', 'foodName category quantity remainingQuantity unit city pickupAddress status expiryDate')
        .populate('donorId', 'name email phone donorProfile')
        .populate('ngoId', 'name email phone ngoProfile')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      DonationRequest.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'All donation requests retrieved successfully', {
      requests,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    });
  } catch (err) {
    return next(err);
  }
}

async function getAnalytics(req, res, next) {
  try {
    const data = await analyticsService.getAdminAnalytics(req.query);
    return sendSuccess(res, 200, 'Analytics retrieved successfully', data);
  } catch (err) {
    return next(err);
  }
}

async function getAuditLogs(req, res, next) {
  try {
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
    const logs = await AuditLog.find({})
      .populate('performedBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(limit);
    return sendSuccess(res, 200, 'Audit logs retrieved successfully', { logs });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  getUsers,
  getUserById,
  updateUserStatus,
  getDonors,
  getDonorDetails,
  getNgos,
  getNgoDetails,
  getAllDonations,
  removeDonationListing,
  getAllRequests,
  getAnalytics,
  getAuditLogs,
};
