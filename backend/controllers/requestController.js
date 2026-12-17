const requestService = require('../services/requestService');
const { sendSuccess } = require('../utils/apiResponse');

async function createRequest(req, res, next) {
  try {
    const requestDoc = await requestService.createRequest(req.user, req.body);
    return sendSuccess(res, 201, 'Donation request submitted successfully', {
      request: requestDoc,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMyRequests(req, res, next) {
  try {
    const result = await requestService.getMyRequests(req.user._id, req.query);
    return sendSuccess(res, 200, 'NGO requests retrieved successfully', result);
  } catch (err) {
    return next(err);
  }
}

async function getReceivedRequests(req, res, next) {
  try {
    const result = await requestService.getReceivedRequests(req.user._id, req.query);
    return sendSuccess(res, 200, 'Received donation requests retrieved successfully', result);
  } catch (err) {
    return next(err);
  }
}

async function getRequestById(req, res, next) {
  try {
    const requestDoc = await requestService.getRequestById(req.params.id, req.user);
    return sendSuccess(res, 200, 'Request details retrieved successfully', {
      request: requestDoc,
    });
  } catch (err) {
    return next(err);
  }
}

async function approveRequest(req, res, next) {
  try {
    const requestDoc = await requestService.approveRequest(req.user._id, req.params.id);
    return sendSuccess(res, 200, 'Donation request approved and pickup code generated', {
      request: requestDoc,
    });
  } catch (err) {
    return next(err);
  }
}

async function rejectRequest(req, res, next) {
  try {
    const requestDoc = await requestService.rejectRequest(
      req.user._id,
      req.params.id,
      req.body?.rejectionReason
    );
    return sendSuccess(res, 200, 'Donation request rejected', { request: requestDoc });
  } catch (err) {
    return next(err);
  }
}

async function cancelRequest(req, res, next) {
  try {
    const requestDoc = await requestService.cancelRequest(req.user._id, req.params.id);
    return sendSuccess(res, 200, 'Donation request cancelled', { request: requestDoc });
  } catch (err) {
    return next(err);
  }
}

async function verifyPickup(req, res, next) {
  try {
    const requestDoc = await requestService.verifyPickup(
      req.user._id,
      req.params.id,
      req.body.pickupCode
    );
    return sendSuccess(res, 200, 'Pickup verified and completed successfully', {
      request: requestDoc,
    });
  } catch (err) {
    return next(err);
  }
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
