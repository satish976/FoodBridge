const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { verifyToken } = require('../utils/jwt');

async function authenticate(req, _res, next) {
  try {
    let token = null;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies && req.cookies.foodbridge_token) {
      token = req.cookies.foodbridge_token;
    }

    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please log in.'));
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch {
      return next(new ApiError(401, 'Invalid or expired authentication token.'));
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new ApiError(401, 'User account no longer exists.'));
    }

    if (user.accountStatus !== 'active') {
      return next(
        new ApiError(403, 'Your account has been deactivated. Please contact an administrator.')
      );
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

function authorizeRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Access denied. This action requires one of the following roles: ${roles.join(', ')}.`)
      );
    }
    return next();
  };
}

module.exports = {
  authenticate,
  authorizeRoles,
};
