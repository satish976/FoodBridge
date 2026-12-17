const express = require('express');
const requestController = require('../controllers/requestController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const {
  createRequestValidator,
  rejectRequestValidator,
  verifyPickupValidator,
} = require('../validators/requestValidator');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  authorizeRoles('ngo'),
  createRequestValidator,
  validateRequest,
  requestController.createRequest
);
router.get('/my-requests', authorizeRoles('ngo'), requestController.getMyRequests);
router.get('/received', authorizeRoles('donor'), requestController.getReceivedRequests);

router.get('/:id', authorizeRoles('ngo', 'donor', 'admin'), requestController.getRequestById);
router.patch('/:id/approve', authorizeRoles('donor'), requestController.approveRequest);
router.patch(
  '/:id/reject',
  authorizeRoles('donor'),
  rejectRequestValidator,
  validateRequest,
  requestController.rejectRequest
);
router.patch('/:id/cancel', authorizeRoles('ngo'), requestController.cancelRequest);
router.post(
  '/:id/verify-pickup',
  authorizeRoles('ngo'),
  verifyPickupValidator,
  validateRequest,
  requestController.verifyPickup
);

module.exports = router;
