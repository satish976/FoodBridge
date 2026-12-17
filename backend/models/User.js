const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const donorProfileSchema = new mongoose.Schema(
  {
    organizationName: { type: String, trim: true, default: '' },
    category: {
      type: String,
      enum: ['Restaurant', 'Hotel', 'Supermarket', 'Individual', 'Catering', 'Other', ''],
      default: '',
    },
    location: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const ngoProfileSchema = new mongoose.Schema(
  {
    organizationName: { type: String, trim: true, default: '' },
    registrationNumber: { type: String, trim: true, default: '' },
    contactPerson: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      minlength: [7, 'Phone number is too short'],
      maxlength: [20, 'Phone number is too long'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['donor', 'ngo', 'admin'],
      default: 'donor',
      index: true,
    },
    accountStatus: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true,
    },
    donorProfile: {
      type: donorProfileSchema,
      default: undefined,
    },
    ngoProfile: {
      type: ngoProfileSchema,
      default: undefined,
    },
    isDemoData: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
