const jwt = require('jsonwebtoken');
const config = require('../config/env');
const db = require('../config/db');
const ApiError = require('../utils/ApiError');

// Verifies JWT and attaches req.user = { userId, roleId, roleName }
async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication token missing.');
  }

  const token = authHeader.split(' ')[1];

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwt.secret);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired token.');
  }

  const { rows } = await db.query(
    `SELECT u.user_id, u.email, u.full_name, u.is_active, u.is_approved, r.role_name
     FROM users u JOIN roles r ON u.role_id = r.role_id
     WHERE u.user_id = $1`,
    [decoded.userId]
  );

  const user = rows[0];
  if (!user) throw new ApiError(401, 'User no longer exists.');
  if (!user.is_active) throw new ApiError(403, 'Account has been deactivated.');

  req.user = {
    userId: user.user_id,
    email: user.email,
    fullName: user.full_name,
    roleName: user.role_name,
    isApproved: user.is_approved,
  };

  next();
}

// Restrict access to specific roles: authorize('admin'), authorize('admin', 'field_officer')
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) throw new ApiError(401, 'Not authenticated.');
    if (!allowedRoles.includes(req.user.roleName)) {
      throw new ApiError(403, 'You do not have permission to perform this action.');
    }
    next();
  };
}

module.exports = { authenticate, authorize };
