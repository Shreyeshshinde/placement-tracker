const { validationResult } = require('express-validator');
const { ApiError } = require('../utils/apiResponse');

/**
 * Runs after express-validator chains. Collects failures into a 422 with
 * errors: [{ field, message }].
 */
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array({ onlyFirstError: true }).map((e) => ({
    field: e.path,
    message: e.msg,
  }));
  return next(new ApiError(422, 'Validation failed', errors));
}

module.exports = validate;
