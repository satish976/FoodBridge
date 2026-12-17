const analyticsService = require('../services/analyticsService');
const { sendSuccess } = require('../utils/apiResponse');

async function getPublicImpact(_req, res, next) {
  try {
    const stats = await analyticsService.getPublicImpactStats();
    return sendSuccess(res, 200, 'Impact statistics retrieved successfully', stats);
  } catch (err) {
    return next(err);
  }
}

async function getDonorDashboard(req, res, next) {
  try {
    const data = await analyticsService.getDonorDashboard(req.user._id);
    return sendSuccess(res, 200, 'Donor dashboard retrieved successfully', data);
  } catch (err) {
    return next(err);
  }
}

async function getNgoDashboard(req, res, next) {
  try {
    const data = await analyticsService.getNgoDashboard(req.user);
    return sendSuccess(res, 200, 'NGO dashboard retrieved successfully', data);
  } catch (err) {
    return next(err);
  }
}

async function getAdminDashboard(_req, res, next) {
  try {
    const data = await analyticsService.getAdminDashboard();
    return sendSuccess(res, 200, 'Admin dashboard retrieved successfully', data);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPublicImpact,
  getDonorDashboard,
  getNgoDashboard,
  getAdminDashboard,
};
