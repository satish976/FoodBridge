const mongoose = require('mongoose');

const REQUEST_STATUSES = [
  'Pending',
  'Approved',
  'Rejected',
  'Ready for Pickup',
  'Completed',
  'Cancelled',
];

const donationRequestSchema = new mongoose.Schema(
  {
    donationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation',
      required: true,
      index: true,
    },
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requestedQuantity: {
      type: Number,
      required: [true, 'Requested quantity is required'],
      min: [1, 'Requested quantity must be greater than zero'],
    },
    approvedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Approved quantity cannot be negative'],
    },
    beneficiaryCount: {
      type: Number,
      required: [true, 'Number of beneficiaries is required'],
      min: [1, 'Beneficiary count must be at least 1'],
    },
    pickupContact: {
      type: String,
      required: [true, 'Pickup contact person is required'],
      trim: true,
      maxlength: [100, 'Pickup contact name cannot exceed 100 characters'],
    },
    pickupPhone: {
      type: String,
      required: [true, 'Pickup contact phone is required'],
      trim: true,
      maxlength: [20, 'Pickup phone cannot exceed 20 characters'],
    },
    message: {
      type: String,
      trim: true,
      maxlength: [500, 'Message cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: 'Pending',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [300, 'Rejection reason cannot exceed 300 characters'],
      default: '',
    },
    pickupCodeHash: {
      type: String,
      select: false,
      default: null,
    },
    pickupCodeEncrypted: {
      type: String,
      select: false,
      default: null,
    },
    pickupCompletedAt: {
      type: Date,
      default: null,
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
        delete ret.pickupCodeHash;
        delete ret.pickupCodeEncrypted;
        delete ret.__v;
        return ret;
      },
    },
  }
);

donationRequestSchema.index({ donationId: 1, ngoId: 1 });
donationRequestSchema.index({ donorId: 1, status: 1, createdAt: -1 });
donationRequestSchema.index({ ngoId: 1, status: 1, createdAt: -1 });

const DonationRequest = mongoose.model('DonationRequest', donationRequestSchema);
DonationRequest.REQUEST_STATUSES = REQUEST_STATUSES;

module.exports = DonationRequest;
