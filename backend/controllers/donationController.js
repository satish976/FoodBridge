const donationService = require('../services/donationService');
const { sendSuccess } = require('../utils/apiResponse');

async function createDonation(req, res, next) {
  try {
    const donation = await donationService.createDonation(req.user._id, req.body, req.file);
    return sendSuccess(res, 201, 'Donation created successfully', { donation });
  } catch (err) {
    return next(err);
  }
}

async function getDonations(req, res, next) {
  try {
    const result = await donationService.listDonations(req.query);
    return sendSuccess(res, 200, 'Donations retrieved successfully', result);
  } catch (err) {
    return next(err);
  }
}

async function getRecommendedDonations(req, res, next) {
  try {
    const limit = Math.min(12, Math.max(1, parseInt(req.query.limit, 10) || 6));
    const recommendations = await donationService.getRecommendedDonations(req.user, limit);
    return sendSuccess(res, 200, 'Recommended donations retrieved successfully', {
      recommendations,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMyDonations(req, res, next) {
  try {
    const result = await donationService.getMyDonations(req.user._id, req.query);
    return sendSuccess(res, 200, 'Donor donations retrieved successfully', result);
  } catch (err) {
    return next(err);
  }
}

async function getDonationById(req, res, next) {
  try {
    const result = await donationService.getDonationById(req.params.id, req.user);
    return sendSuccess(res, 200, 'Donation details retrieved successfully', result);
  } catch (err) {
    return next(err);
  }
}

async function updateDonation(req, res, next) {
  try {
    const donation = await donationService.updateDonation(
      req.user._id,
      req.params.id,
      req.body,
      req.file
    );
    return sendSuccess(res, 200, 'Donation updated successfully', { donation });
  } catch (err) {
    return next(err);
  }
}

async function deleteDonation(req, res, next) {
  try {
    const result = await donationService.deleteDonation(req.user._id, req.params.id);
    return sendSuccess(res, 200, 'Donation deleted successfully', result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createDonation,
  getDonations,
  getRecommendedDonations,
  getMyDonations,
  getDonationById,
  updateDonation,
  deleteDonation,
};
