const express = require('express');
const donationController = require('../controllers/donationController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const { uploadFoodImage } = require('../middleware/upload');
const {
  createDonationValidator,
  updateDonationValidator,
} = require('../validators/donationValidator');

const router = express.Router();

router.use(authenticate);

// Specific routes MUST precede parameterized /:id route
router.get('/my-donations', authorizeRoles('donor'), donationController.getMyDonations);
router.get('/recommended', authorizeRoles('ngo'), donationController.getRecommendedDonations);

router.get('/', authorizeRoles('ngo', 'donor', 'admin'), donationController.getDonations);
router.post(
  '/',
  authorizeRoles('donor'),
  uploadFoodImage.single('image'),
  createDonationValidator,
  validateRequest,
  donationController.createDonation
);

router.get('/:id', donationController.getDonationById);
router.put(
  '/:id',
  authorizeRoles('donor'),
  uploadFoodImage.single('image'),
  updateDonationValidator,
  validateRequest,
  donationController.updateDonation
);
router.delete('/:id', authorizeRoles('donor'), donationController.deleteDonation);

module.exports = router;
