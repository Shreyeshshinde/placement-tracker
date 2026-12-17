const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { ApiError } = require('../utils/apiResponse');

/**
 * Requires a valid "Authorization: Bearer <token>" header and sets req.user = { id }.
 * Invalid or expired tokens fall through to the error handler as 401s.
 */
function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new ApiError(401, 'Authentication required'));
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.user = { id: payload.id };
    return next();
  } catch (err) {
    return next(err); // JsonWebTokenError / TokenExpiredError -> 401 in errorHandler
  }
}

module.exports = auth;
