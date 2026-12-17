const mongoose = require('mongoose');
const env = require('../config/env');
const { ApiError, failure } = require('../utils/apiResponse');

/**
 * Central error handler. Converts every error into
 * { success: false, message, errors? } with the right status code.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Our own errors (incl. 422 from validate middleware)
  if (err instanceof ApiError) {
    return failure(res, err.statusCode, err.message, err.errors);
  }

  // Mongoose schema validation (e.g. deadline < appliedDate at the model level)
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return failure(res, 400, 'Invalid data', errors);
  }

  // Malformed ObjectId or un-castable value
  if (err instanceof mongoose.Error.CastError) {
    return failure(res, 400, `Invalid ${err.path}: ${err.value}`, [
      { field: err.path, message: `Invalid ${err.kind}` },
    ]);
  }

  // Duplicate key (unique email, or unique user+company+role)
  if (err && err.code === 11000) {
    const fields = Object.keys(err.keyValue || err.keyPattern || {});
    const userFacing = fields.filter((f) => f !== 'user');
    return failure(
      res,
      409,
      `Duplicate value for ${userFacing.join(', ') || 'unique field'}`,
      userFacing.map((field) => ({ field, message: 'Already exists' }))
    );
  }

  // JWT problems
  if (err && (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError')) {
    return failure(res, 401, 'Invalid token');
  }
  if (err && err.name === 'TokenExpiredError') {
    return failure(res, 401, 'Token expired');
  }

  // Malformed JSON body
  if (err && err.type === 'entity.parse.failed') {
    return failure(res, 400, 'Malformed JSON body');
  }

  if (env.NODE_ENV !== 'test') console.error(err);
  return failure(res, 500, 'Internal server error');
}

module.exports = errorHandler;
