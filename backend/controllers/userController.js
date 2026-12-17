const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');

async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    return sendSuccess(res, 200, 'Profile retrieved successfully', { user });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const { name, phone, donorProfile, ngoProfile } = req.body;

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;

    if (user.role === 'donor' && donorProfile) {
      user.donorProfile = {
        organizationName: donorProfile.organizationName ?? user.donorProfile?.organizationName ?? '',
        category: donorProfile.category ?? user.donorProfile?.category ?? 'Individual',
        location: donorProfile.location ?? user.donorProfile?.location ?? '',
        address: donorProfile.address ?? user.donorProfile?.address ?? '',
      };
    }

    if (user.role === 'ngo' && ngoProfile) {
      user.ngoProfile = {
        organizationName: ngoProfile.organizationName ?? user.ngoProfile?.organizationName ?? '',
        registrationNumber:
          ngoProfile.registrationNumber ?? user.ngoProfile?.registrationNumber ?? '',
        contactPerson: ngoProfile.contactPerson ?? user.ngoProfile?.contactPerson ?? '',
        location: ngoProfile.location ?? user.ngoProfile?.location ?? '',
        address: ngoProfile.address ?? user.ngoProfile?.address ?? '',
        description: ngoProfile.description ?? user.ngoProfile?.description ?? '',
      };
    }

    await user.save();
    return sendSuccess(res, 200, 'Profile updated successfully', { user });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      throw new ApiError(400, 'Current password is incorrect');
    }

    user.password = newPassword;
    await user.save();

    return sendSuccess(res, 200, 'Password changed successfully');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
};
