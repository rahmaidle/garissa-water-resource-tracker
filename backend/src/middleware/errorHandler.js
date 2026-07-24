const ApiError = require('../utils/ApiError');

function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let { statusCode, message } = err;

  if (!statusCode) statusCode = 500;
  if (!message) message = 'Internal server error.';

  // Postgres specific error translations
  if (err.code === '23505') {
    statusCode = 409;
    message = 'A record with these details already exists.';
  }
  if (err.code === '23503') {
    statusCode = 409;
    message = 'This action violates a data relationship constraint.';
  }
  if (err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid input format.';
  }

  if (process.env.NODE_ENV !== 'production') {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
}

module.exports = { notFoundHandler, errorHandler };
