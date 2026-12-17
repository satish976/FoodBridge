const express = require('express');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const { updateProfileValidator, changePasswordValidator } = require('../validators/userValidator');

const router = express.Router();

router.use(authenticate);

router.get('/profile', userController.getProfile);
router.put('/profile', updateProfileValidator, validateRequest, userController.updateProfile);
router.patch(
  '/change-password',
  changePasswordValidator,
  validateRequest,
  userController.changePassword
);

module.exports = router;
