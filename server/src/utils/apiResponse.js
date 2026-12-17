/**
 * Every response has the shape { success, message, data } or { success, message, errors }.
 */

class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    if (errors) this.errors = errors;
  }
}

function success(res, statusCode, message, data = null) {
  return res.status(statusCode).json({ success: true, message, data });
}

function failure(res, statusCode, message, errors) {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
}

module.exports = { ApiError, success, failure };
