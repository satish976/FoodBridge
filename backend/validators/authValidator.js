const { body } = require('express-validator');

const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(/^[0-9+\-\s()]{7,20}$/)
    .withMessage('Please provide a valid phone number'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long'),
  body('confirmPassword')
    .optional({ nullable: true })
    .custom((value, { req }) => {
      if (value !== undefined && value !== req.body.password) {
        throw new Error('Password and confirm password do not match');
      }
      return true;
    }),
  body('role')
    .trim()
    .notEmpty()
    .withMessage('Account type (donor or ngo) is required')
    .isIn(['donor', 'ngo'])
    .withMessage('Public registration is only allowed for Donor or NGO accounts'),
  // Donor profile checks
  body('donorProfile.organizationName').custom((val, { req }) => {
    if (req.body.role === 'donor' && (!val || !String(val).trim())) {
      throw new Error('Donor / Restaurant name is required');
    }
    return true;
  }),
  body('donorProfile.category').custom((val, { req }) => {
    const allowed = ['Restaurant', 'Hotel', 'Supermarket', 'Individual', 'Catering', 'Other'];
    if (req.body.role === 'donor' && (!val || !allowed.includes(val))) {
      throw new Error('Please select a valid donor category');
    }
    return true;
  }),
  body('donorProfile.location').custom((val, { req }) => {
    if (req.body.role === 'donor' && (!val || !String(val).trim())) {
      throw new Error('Donor location / city is required');
    }
    return true;
  }),
  body('donorProfile.address').custom((val, { req }) => {
    if (req.body.role === 'donor' && (!val || !String(val).trim())) {
      throw new Error('Donor address is required');
    }
    return true;
  }),
  // NGO profile checks
  body('ngoProfile.organizationName').custom((val, { req }) => {
    if (req.body.role === 'ngo' && (!val || !String(val).trim())) {
      throw new Error('Organization name is required for NGO registration');
    }
    return true;
  }),
  body('ngoProfile.contactPerson').custom((val, { req }) => {
    if (req.body.role === 'ngo' && (!val || !String(val).trim())) {
      throw new Error('Contact person is required for NGO registration');
    }
    return true;
  }),
  body('ngoProfile.location').custom((val, { req }) => {
    if (req.body.role === 'ngo' && (!val || !String(val).trim())) {
      throw new Error('NGO location / city is required');
    }
    return true;
  }),
  body('ngoProfile.address').custom((val, { req }) => {
    if (req.body.role === 'ngo' && (!val || !String(val).trim())) {
      throw new Error('NGO address is required');
    }
    return true;
  }),
  body('ngoProfile.description').custom((val, { req }) => {
    if (req.body.role === 'ngo' && (!val || !String(val).trim())) {
      throw new Error('Organization description is required for NGO registration');
    }
    return true;
  }),
];

const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

module.exports = {
  registerValidator,
  loginValidator,
};
