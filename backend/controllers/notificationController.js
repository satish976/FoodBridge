const notificationService = require('../services/notificationService');
const { sendSuccess } = require('../utils/apiResponse');

async function getNotifications(req, res, next) {
  try {
    const result = await notificationService.getUserNotifications(req.user._id, req.query);
    return sendSuccess(res, 200, 'Notifications retrieved successfully', result);
  } catch (err) {
    return next(err);
  }
}

async function markAsRead(req, res, next) {
  try {
    const notification = await notificationService.markAsRead(req.user._id, req.params.id);
    return sendSuccess(res, 200, 'Notification marked as read', { notification });
  } catch (err) {
    return next(err);
  }
}

async function markAllAsRead(req, res, next) {
  try {
    const result = await notificationService.markAllAsRead(req.user._id);
    return sendSuccess(res, 200, 'All notifications marked as read', result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
