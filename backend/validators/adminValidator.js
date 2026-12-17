const { body, param } = require('express-validator');

const updateUserStatusValidator = [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('accountStatus')
    .notEmpty()
    .withMessage('Account status is required')
    .isIn(['active', 'inactive'])
    .withMessage('Account status must be "active" or "inactive"'),
  body('role').custom((val) => {
    if (val !== undefined) {
      throw new Error('Unauthorized role modification is not permitted');
    }
    return true;
  }),
];

const removeDonationValidator = [
  param('id').isMongoId().withMessage('Invalid donation ID'),
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Removal reason cannot exceed 300 characters'),
];

module.exports = {
  updateUserStatusValidator,
  removeDonationValidator,
};
