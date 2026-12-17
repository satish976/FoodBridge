const { body } = require('express-validator');
const Donation = require('../models/Donation');

const createDonationValidator = [
  body('foodName')
    .trim()
    .notEmpty()
    .withMessage('Food name is required')
    .isLength({ min: 2, max: 120 })
    .withMessage('Food name must be between 2 and 120 characters'),
  body('category')
    .notEmpty()
    .withMessage('Food category is required')
    .isIn(Donation.FOOD_CATEGORIES)
    .withMessage('Invalid food category'),
  body('quantity')
    .notEmpty()
    .withMessage('Quantity is required')
    .isFloat({ gt: 0 })
    .withMessage('Quantity must be greater than zero'),
  body('unit')
    .notEmpty()
    .withMessage('Quantity unit is required')
    .isIn(Donation.QUANTITY_UNITS)
    .withMessage('Invalid quantity unit'),
  body('preparationDate')
    .notEmpty()
    .withMessage('Preparation date and time is required')
    .isISO8601()
    .withMessage('Invalid preparation date format'),
  body('expiryDate')
    .notEmpty()
    .withMessage('Expiry date and time is required')
    .isISO8601()
    .withMessage('Invalid expiry date format')
    .custom((val, { req }) => {
      const expiry = new Date(val);
      const prep = new Date(req.body.preparationDate);
      if (Number.isNaN(expiry.getTime())) {
        throw new Error('Invalid expiry date');
      }
      if (!Number.isNaN(prep.getTime()) && expiry <= prep) {
        throw new Error('Expiry date and time must be after preparation date and time');
      }
      if (expiry <= new Date()) {
        throw new Error('Expired food cannot be published');
      }
      return true;
    }),
  body('pickupAddress')
    .trim()
    .notEmpty()
    .withMessage('Pickup address is required')
    .isLength({ max: 300 })
    .withMessage('Pickup address cannot exceed 300 characters'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State is required'),
  body('pincode')
    .trim()
    .notEmpty()
    .withMessage('Pincode is required')
    .matches(/^[0-9A-Za-z\-\s]{4,12}$/)
    .withMessage('Please provide a valid pincode'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('storageInstructions')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Storage instructions cannot exceed 300 characters'),
];

const updateDonationValidator = [
  body('foodName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Food name must be between 2 and 120 characters'),
  body('category')
    .optional()
    .isIn(Donation.FOOD_CATEGORIES)
    .withMessage('Invalid food category'),
  body('quantity')
    .optional()
    .isFloat({ gt: 0 })
    .withMessage('Quantity must be greater than zero'),
  body('unit')
    .optional()
    .isIn(Donation.QUANTITY_UNITS)
    .withMessage('Invalid quantity unit'),
  body('preparationDate').optional().isISO8601().withMessage('Invalid preparation date format'),
  body('expiryDate').optional().isISO8601().withMessage('Invalid expiry date format'),
  body('pickupAddress')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Pickup address cannot be empty')
    .isLength({ max: 300 })
    .withMessage('Pickup address cannot exceed 300 characters'),
  body('city').optional().trim().notEmpty().withMessage('City cannot be empty'),
  body('state').optional().trim().notEmpty().withMessage('State cannot be empty'),
  body('pincode')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Pincode cannot be empty')
    .matches(/^[0-9A-Za-z\-\s]{4,12}$/)
    .withMessage('Please provide a valid pincode'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('storageInstructions')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Storage instructions cannot exceed 300 characters'),
];

module.exports = {
  createDonationValidator,
  updateDonationValidator,
};
