const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

// Runs after express-validator check(...) chains; throws formatted 400 on failure.
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    const error = new ApiError(400, 'Validation failed.');
    error.details = formatted;
    return next(error);
  }
  next();
}

module.exports = validate;
