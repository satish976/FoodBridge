const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Public impact endpoint for the landing page and public impact tracker
router.get('/public-impact', dashboardController.getPublicImpact);

router.get('/donor', authenticate, authorizeRoles('donor'), dashboardController.getDonorDashboard);
router.get('/ngo', authenticate, authorizeRoles('ngo'), dashboardController.getNgoDashboard);
router.get('/admin', authenticate, authorizeRoles('admin'), dashboardController.getAdminDashboard);

module.exports = router;
