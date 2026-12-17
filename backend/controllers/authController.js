const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { signToken, getCookieOptions } = require('../utils/jwt');

async function register(req, res, next) {
  try {
    const { name, email, phone, password, role, donorProfile, ngoProfile } = req.body;

    // Security safeguard: public registration is strictly limited to donor or ngo
    if (!['donor', 'ngo'].includes(role)) {
      throw new ApiError(403, 'Public registration is restricted to Donor and NGO roles');
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new ApiError(409, 'An account with this email address already exists');
    }

    const userData = {
      name,
      email: email.toLowerCase(),
      phone,
      password,
      role,
      accountStatus: 'active',
    };

    if (role === 'donor') {
      userData.donorProfile = {
        organizationName: donorProfile?.organizationName || '',
        category: donorProfile?.category || 'Individual',
        location: donorProfile?.location || '',
        address: donorProfile?.address || '',
      };
    } else if (role === 'ngo') {
      userData.ngoProfile = {
        organizationName: ngoProfile?.organizationName || '',
        registrationNumber: ngoProfile?.registrationNumber || '',
        contactPerson: ngoProfile?.contactPerson || name,
        location: ngoProfile?.location || '',
        address: ngoProfile?.address || '',
        description: ngoProfile?.description || '',
      };
    }

    const user = await User.create(userData);
    const token = signToken(user);

    res.cookie('foodbridge_token', token, getCookieOptions());

    return sendSuccess(res, 201, 'Registration successful', {
      user,
      token,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password');
    }

    if (user.accountStatus !== 'active') {
      throw new ApiError(
        403,
        'Your account is currently deactivated. Please contact the platform administrator.'
      );
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password');
    }

    const token = signToken(user);
    res.cookie('foodbridge_token', token, getCookieOptions());

    const safeUser = user.toJSON();

    return sendSuccess(res, 200, 'Login successful', {
      user: safeUser,
      token,
    });
  } catch (err) {
    return next(err);
  }
}

async function adminLogin(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      throw new ApiError(401, 'Invalid administrator credentials');
    }

    if (user.role !== 'admin') {
      throw new ApiError(403, 'Access denied. This portal is restricted to administrators.');
    }

    if (user.accountStatus !== 'active') {
      throw new ApiError(403, 'This administrator account is currently deactivated.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid administrator credentials');
    }

    const token = signToken(user);
    res.cookie('foodbridge_token', token, getCookieOptions());

    return sendSuccess(res, 200, 'Administrator login successful', {
      user: user.toJSON(),
      token,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res, next) {
  try {
    return sendSuccess(res, 200, 'Current user retrieved', {
      user: req.user,
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(_req, res, next) {
  try {
    res.clearCookie('foodbridge_token', { path: '/' });
    return sendSuccess(res, 200, 'Logged out successfully');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  adminLogin,
  getMe,
  logout,
};
