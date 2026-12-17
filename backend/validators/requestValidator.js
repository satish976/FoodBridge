const { body } = require('express-validator');

const createRequestValidator = [
  body('donationId')
    .notEmpty()
    .withMessage('Donation ID is required')
    .isMongoId()
    .withMessage('Invalid donation ID'),
  body('requestedQuantity')
    .notEmpty()
    .withMessage('Requested quantity is required')
    .isFloat({ gt: 0 })
    .withMessage('Requested quantity must be greater than zero'),
  body('beneficiaryCount')
    .notEmpty()
    .withMessage('Number of beneficiaries is required')
    .isInt({ min: 1 })
    .withMessage('Number of beneficiaries must be at least 1'),
  body('pickupContact')
    .trim()
    .notEmpty()
    .withMessage('Pickup contact person is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Pickup contact name must be between 2 and 100 characters'),
  body('pickupPhone')
    .trim()
    .notEmpty()
    .withMessage('Contact number is required')
    .matches(/^[0-9+\-\s()]{7,20}$/)
    .withMessage('Please provide a valid contact phone number'),
  body('message')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Message cannot exceed 500 characters'),
];

const rejectRequestValidator = [
  body('rejectionReason')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Rejection reason cannot exceed 300 characters'),
];

const verifyPickupValidator = [
  body('pickupCode')
    .trim()
    .notEmpty()
    .withMessage('Pickup verification code is required')
    .isLength({ min: 4, max: 30 })
    .withMessage('Invalid pickup verification code format'),
];

module.exports = {
  createRequestValidator,
  rejectRequestValidator,
  verifyPickupValidator,
};
