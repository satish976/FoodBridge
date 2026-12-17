const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const {
  updateUserStatusValidator,
  removeDonationValidator,
} = require('../validators/adminValidator');

const router = express.Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUserById);
router.patch(
  '/users/:id/status',
  updateUserStatusValidator,
  validateRequest,
  adminController.updateUserStatus
);
router.get('/donors', adminController.getDonors);
router.get('/donors/:id', adminController.getDonorDetails);
router.get('/ngos', adminController.getNgos);
router.get('/ngos/:id', adminController.getNgoDetails);
router.get('/donations', adminController.getAllDonations);
router.delete(
  '/donations/:id',
  removeDonationValidator,
  validateRequest,
  adminController.removeDonationListing
);
router.get('/requests', adminController.getAllRequests);
router.get('/analytics', adminController.getAnalytics);
router.get('/audit-logs', adminController.getAuditLogs);

module.exports = router;
