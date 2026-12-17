const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const { authRateLimiter } = require('../middleware/rateLimiters');
const { registerValidator, loginValidator } = require('../validators/authValidator');

const router = express.Router();

router.post('/register', authRateLimiter, registerValidator, validateRequest, authController.register);
router.post('/login', authRateLimiter, loginValidator, validateRequest, authController.login);
router.post('/admin/login', authRateLimiter, loginValidator, validateRequest, authController.adminLogin);
router.get('/me', authenticate, authController.getMe);
router.post('/logout', authController.logout);

module.exports = router;
