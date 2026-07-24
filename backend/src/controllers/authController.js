const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../config/db');
const config = require('../config/env');
const ApiError = require('../utils/ApiError');
const { success } = require('../utils/ApiResponse');
const { logAudit } = require('../utils/audit');
const { sendEmail } = require('../utils/mailer');

const SALT_ROUNDS = 10;

function signAccessToken(userId) {
  return jwt.sign({ userId }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
}

function signRefreshToken(userId) {
  return jwt.sign({ userId }, config.jwt.refreshSecret, { expiresIn: config.jwt.refreshExpiresIn });
}

// POST /api/auth/register
// Public users self-activate; admin/field_officer accounts require admin approval.
async function register(req, res) {
  const { fullName, email, phone, password, role } = req.body;

  const { rows: existing } = await db.query('SELECT user_id FROM users WHERE email = $1', [email]);
  if (existing.length > 0) throw new ApiError(409, 'An account with this email already exists.');

  const roleName = ['field_officer'].includes(role) ? role : 'public_user';
  const { rows: roleRows } = await db.query('SELECT role_id FROM roles WHERE role_name = $1', [roleName]);
  if (roleRows.length === 0) throw new ApiError(400, 'Invalid role specified.');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const isApproved = roleName === 'public_user'; // public users don't need approval
  const verificationToken = crypto.randomBytes(32).toString('hex');

  const { rows } = await db.query(
    `INSERT INTO users (full_name, email, phone, password_hash, role_id, is_approved, email_verification_token)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING user_id, full_name, email, is_approved`,
    [fullName, email, phone || null, passwordHash, roleRows[0].role_id, isApproved, verificationToken]
  );

  const user = rows[0];

  const verifyUrl = `${config.clientUrl}/verify-email?token=${verificationToken}`;
  await sendEmail({
    to: email,
    subject: 'Verify your GWRT account',
    html: `<p>Hi ${fullName},</p><p>Please verify your email by clicking the link below:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
  });

  await logAudit({ userId: user.user_id, action: 'REGISTER', entityType: 'user', entityId: user.user_id, ipAddress: req.ip });

  return success(res, 201, isApproved
    ? 'Registration successful. Please check your email to verify your account.'
    : 'Registration successful. Your account is pending administrator approval.', {
    userId: user.user_id,
    email: user.email,
  });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;

  const { rows } = await db.query(
    `SELECT u.user_id, u.full_name, u.email, u.password_hash, u.is_active, u.is_approved,
            u.is_email_verified, r.role_name
     FROM users u JOIN roles r ON u.role_id = r.role_id
     WHERE u.email = $1`,
    [email]
  );

  const user = rows[0];
  if (!user) throw new ApiError(401, 'Invalid email or password.');

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) throw new ApiError(401, 'Invalid email or password.');

  if (!user.is_active) throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  if (!user.is_approved) throw new ApiError(403, 'Your account is pending administrator approval.');

  const accessToken = signAccessToken(user.user_id);
  const refreshToken = signRefreshToken(user.user_id);

  await db.query('UPDATE users SET last_login_at = NOW() WHERE user_id = $1', [user.user_id]);
  await logAudit({ userId: user.user_id, action: 'LOGIN', entityType: 'user', entityId: user.user_id, ipAddress: req.ip });

  return success(res, 200, 'Login successful.', {
    accessToken,
    refreshToken,
    user: {
      userId: user.user_id,
      fullName: user.full_name,
      email: user.email,
      role: user.role_name,
      isEmailVerified: user.is_email_verified,
    },
  });
}

// POST /api/auth/refresh
async function refresh(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) throw new ApiError(400, 'Refresh token is required.');

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, config.jwt.refreshSecret);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  const { rows } = await db.query('SELECT user_id, is_active FROM users WHERE user_id = $1', [decoded.userId]);
  if (rows.length === 0 || !rows[0].is_active) throw new ApiError(401, 'User no longer valid.');

  const accessToken = signAccessToken(decoded.userId);
  return success(res, 200, 'Token refreshed.', { accessToken });
}

// GET /api/auth/verify-email?token=...
async function verifyEmail(req, res) {
  const { token } = req.query;
  if (!token) throw new ApiError(400, 'Verification token is required.');

  const { rows } = await db.query('SELECT user_id FROM users WHERE email_verification_token = $1', [token]);
  if (rows.length === 0) throw new ApiError(400, 'Invalid or expired verification token.');

  await db.query(
    'UPDATE users SET is_email_verified = TRUE, email_verification_token = NULL WHERE user_id = $1',
    [rows[0].user_id]
  );

  return success(res, 200, 'Email verified successfully. You can now log in.');
}

// POST /api/auth/forgot-password
async function forgotPassword(req, res) {
  const { email } = req.body;
  const { rows } = await db.query('SELECT user_id, full_name FROM users WHERE email = $1', [email]);

  // Always respond the same way to avoid leaking which emails are registered.
  if (rows.length === 0) {
    return success(res, 200, 'If that email is registered, a reset link has been sent.');
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await db.query(
    'UPDATE users SET reset_password_token = $1, reset_password_expires = $2 WHERE user_id = $3',
    [hashedToken, expires, rows[0].user_id]
  );

  const resetUrl = `${config.clientUrl}/reset-password?token=${resetToken}`;
  await sendEmail({
    to: email,
    subject: 'Reset your GWRT password',
    html: `<p>Hi ${rows[0].full_name},</p><p>Click the link below to reset your password. This link expires in 1 hour.</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
  });

  return success(res, 200, 'If that email is registered, a reset link has been sent.');
}

// POST /api/auth/reset-password
async function resetPassword(req, res) {
  const { token, newPassword } = req.body;
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const { rows } = await db.query(
    'SELECT user_id FROM users WHERE reset_password_token = $1 AND reset_password_expires > NOW()',
    [hashedToken]
  );
  if (rows.length === 0) throw new ApiError(400, 'Invalid or expired reset token.');

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await db.query(
    `UPDATE users SET password_hash = $1, reset_password_token = NULL, reset_password_expires = NULL
     WHERE user_id = $2`,
    [passwordHash, rows[0].user_id]
  );

  return success(res, 200, 'Password reset successfully. You can now log in with your new password.');
}

// GET /api/auth/me
async function getMe(req, res) {
  const { rows } = await db.query(
    `SELECT u.user_id, u.full_name, u.email, u.phone, u.profile_image_url, u.is_email_verified,
            u.created_at, r.role_name
     FROM users u JOIN roles r ON u.role_id = r.role_id WHERE u.user_id = $1`,
    [req.user.userId]
  );
  return success(res, 200, 'Current user retrieved.', rows[0]);
}

module.exports = { register, login, refresh, verifyEmail, forgotPassword, resetPassword, getMe };
