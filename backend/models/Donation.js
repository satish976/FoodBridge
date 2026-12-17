const mongoose = require('mongoose');

const FOOD_CATEGORIES = [
  'Cooked Meals',
  'Fruits',
  'Vegetables',
  'Bakery Products',
  'Packaged Food',
  'Dairy Products',
  'Other',
];

const QUANTITY_UNITS = ['Meals', 'Kilograms', 'Litres', 'Packets', 'Pieces'];

const DONATION_STATUSES = [
  'Available',
  'Partially Reserved',
  'Reserved',
  'Completed',
  'Expired',
  'Cancelled',
  'Removed',
];

const donationSchema = new mongoose.Schema(
  {
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    foodName: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
      minlength: [2, 'Food name must be at least 2 characters'],
      maxlength: [120, 'Food name cannot exceed 120 characters'],
    },
    category: {
      type: String,
      required: [true, 'Food category is required'],
      enum: FOOD_CATEGORIES,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be greater than zero'],
    },
    remainingQuantity: {
      type: Number,
      required: true,
      min: [0, 'Remaining quantity cannot be negative'],
    },
    reservedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Reserved quantity cannot be negative'],
    },
    completedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Completed quantity cannot be negative'],
    },
    unit: {
      type: String,
      required: [true, 'Quantity unit is required'],
      enum: QUANTITY_UNITS,
    },
    preparationDate: {
      type: Date,
      required: [true, 'Food preparation date and time is required'],
    },
    expiryDate: {
      type: Date,
      required: [true, 'Expiry date and time is required'],
      index: true,
    },
    pickupAddress: {
      type: String,
      required: [true, 'Pickup address is required'],
      trim: true,
      maxlength: [300, 'Pickup address cannot exceed 300 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      index: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      trim: true,
    },
    storageInstructions: {
      type: String,
      trim: true,
      maxlength: [300, 'Storage instructions cannot exceed 300 characters'],
      default: '',
    },
    image: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: DONATION_STATUSES,
      default: 'Available',
      index: true,
    },
    isDemoData: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

donationSchema.index({ status: 1, expiryDate: 1 });
donationSchema.index({ city: 1, category: 1, status: 1 });
donationSchema.index({ donorId: 1, createdAt: -1 });

donationSchema.virtual('urgencyLevel').get(function getUrgencyLevel() {
  if (!this.expiryDate) return 'green';
  const now = Date.now();
  const diffHours = (new Date(this.expiryDate).getTime() - now) / (1000 * 60 * 60);
  if (diffHours <= 0) return 'expired';
  if (diffHours < 6) return 'red';
  if (diffHours < 24) return 'orange';
  return 'green';
});

const Donation = mongoose.model('Donation', donationSchema);
Donation.FOOD_CATEGORIES = FOOD_CATEGORIES;
Donation.QUANTITY_UNITS = QUANTITY_UNITS;
Donation.DONATION_STATUSES = DONATION_STATUSES;

module.exports = Donation;
