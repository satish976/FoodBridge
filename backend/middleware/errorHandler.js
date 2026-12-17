const multer = require('multer');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Unable to process request';
  let errors = err.errors || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = `Uploaded file exceeds the maximum allowed size of ${env.maxFileSizeMb}MB.`;
    } else {
      message = err.message || 'File upload error';
    }
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const fieldErrors = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    message = fieldErrors[0]?.message || 'Validation failed';
    errors = fieldErrors;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path || 'resource'}.`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const dupField = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `An account or record with this ${dupField} already exists.`;
  }

  if (statusCode >= 500 && env.nodeEnv === 'production') {
    message = 'An unexpected server error occurred. Please try again later.';
    errors = null;
  }

  if (env.nodeEnv === 'development' && statusCode >= 500) {
    console.error('[ERROR]', err);
  }

  const payload = {
    success: false,
    message,
  };

  if (errors) {
    payload.errors = errors;
  }

  return res.status(statusCode).json(payload);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
