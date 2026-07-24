const bcrypt = require('bcrypt');
const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const { success } = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');
const { logAudit } = require('../utils/audit');

// GET /api/users  (admin only) - list + search + filter + paginate
async function listUsers(req, res) {
  const { page, limit, offset } = getPagination(req.query);
  const { search, role, status } = req.query;

  const conditions = [];
  const params = [];
  let idx = 1;

  if (search) {
    conditions.push(`(u.full_name ILIKE $${idx} OR u.email ILIKE $${idx})`);
    params.push(`%${search}%`);
    idx++;
  }
  if (role) {
    conditions.push(`r.role_name = $${idx}`);
    params.push(role);
    idx++;
  }
  if (status === 'pending') {
    conditions.push(`u.is_approved = FALSE`);
  } else if (status === 'active') {
    conditions.push(`u.is_active = TRUE AND u.is_approved = TRUE`);
  } else if (status === 'inactive') {
    conditions.push(`u.is_active = FALSE`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows: countRows } = await db.query(
    `SELECT COUNT(*) FROM users u JOIN roles r ON u.role_id = r.role_id ${whereClause}`,
    params
  );

  const { rows } = await db.query(
    `SELECT u.user_id, u.full_name, u.email, u.phone, u.is_active, u.is_approved,
            u.is_email_verified, u.created_at, u.last_login_at, r.role_name
     FROM users u JOIN roles r ON u.role_id = r.role_id
     ${whereClause}
     ORDER BY u.created_at DESC
     LIMIT $${idx} OFFSET $${idx + 1}`,
    [...params, limit, offset]
  );

  return success(res, 200, 'Users retrieved.', rows, buildMeta(page, limit, Number(countRows[0].count)));
}

// GET /api/users/:id
async function getUser(req, res) {
  const { rows } = await db.query(
    `SELECT u.user_id, u.full_name, u.email, u.phone, u.is_active, u.is_approved,
            u.is_email_verified, u.profile_image_url, u.created_at, u.last_login_at, r.role_name
     FROM users u JOIN roles r ON u.role_id = r.role_id WHERE u.user_id = $1`,
    [req.params.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'User not found.');
  return success(res, 200, 'User retrieved.', rows[0]);
}

// PATCH /api/users/:id/approve
async function approveUser(req, res) {
  const { rows } = await db.query(
    'UPDATE users SET is_approved = TRUE WHERE user_id = $1 RETURNING user_id, full_name, email',
    [req.params.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'User not found.');

  await db.query(
    `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'success')`,
    [rows[0].user_id, 'Account Approved', 'Your GWRT account has been approved. You can now log in.']
  );
  await logAudit({ userId: req.user.userId, action: 'APPROVE_USER', entityType: 'user', entityId: rows[0].user_id, ipAddress: req.ip });

  return success(res, 200, 'User approved successfully.', rows[0]);
}

// PATCH /api/users/:id/reject
async function rejectUser(req, res) {
  const { rows } = await db.query(
    `SELECT user_id, full_name, email, is_approved FROM users WHERE user_id = $1`,
    [req.params.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'User not found.');
  if (rows[0].is_approved) throw new ApiError(400, 'Cannot reject a user who is already approved.');

  await db.query('UPDATE users SET is_active = FALSE WHERE user_id = $1', [req.params.id]);

  await db.query(
    `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'error')`,
    [rows[0].user_id, 'Registration Rejected', 'Your GWRT account registration was not approved.']
  );
  await logAudit({ userId: req.user.userId, action: 'REJECT_USER', entityType: 'user', entityId: rows[0].user_id, ipAddress: req.ip });

  return success(res, 200, 'User rejected.', { user_id: rows[0].user_id });
}

// PATCH /api/users/:id/status  { isActive: boolean }
async function setUserStatus(req, res) {
  const { isActive } = req.body;
  const { rows } = await db.query(
    'UPDATE users SET is_active = $1 WHERE user_id = $2 RETURNING user_id, full_name, is_active',
    [isActive, req.params.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'User not found.');

  await logAudit({
    userId: req.user.userId,
    action: isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
    entityType: 'user',
    entityId: rows[0].user_id,
    ipAddress: req.ip,
  });

  return success(res, 200, `User ${isActive ? 'activated' : 'deactivated'} successfully.`, rows[0]);
}

// PUT /api/users/:id/role  { role }
async function changeUserRole(req, res) {
  const { role } = req.body;
  const { rows: roleRows } = await db.query('SELECT role_id FROM roles WHERE role_name = $1', [role]);
  if (roleRows.length === 0) throw new ApiError(400, 'Invalid role.');

  const { rows } = await db.query(
    'UPDATE users SET role_id = $1 WHERE user_id = $2 RETURNING user_id, full_name, email',
    [roleRows[0].role_id, req.params.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'User not found.');

  await logAudit({ userId: req.user.userId, action: 'CHANGE_USER_ROLE', entityType: 'user', entityId: rows[0].user_id, details: { role }, ipAddress: req.ip });
  return success(res, 200, 'User role updated.', rows[0]);
}

// DELETE /api/users/:id
async function deleteUser(req, res) {
  const { rows } = await db.query('DELETE FROM users WHERE user_id = $1 RETURNING user_id', [req.params.id]);
  if (rows.length === 0) throw new ApiError(404, 'User not found.');

  await logAudit({ userId: req.user.userId, action: 'DELETE_USER', entityType: 'user', entityId: req.params.id, ipAddress: req.ip });
  return success(res, 200, 'User deleted successfully.');
}

// PUT /api/users/me  - update own profile
async function updateProfile(req, res) {
  const { fullName, phone } = req.body;
  const { rows } = await db.query(
    `UPDATE users SET full_name = COALESCE($1, full_name), phone = COALESCE($2, phone)
     WHERE user_id = $3 RETURNING user_id, full_name, email, phone`,
    [fullName || null, phone || null, req.user.userId]
  );
  return success(res, 200, 'Profile updated successfully.', rows[0]);
}

// PUT /api/users/me/password - change own password
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const { rows } = await db.query('SELECT password_hash FROM users WHERE user_id = $1', [req.user.userId]);

  const match = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!match) throw new ApiError(401, 'Current password is incorrect.');

  const newHash = await bcrypt.hash(newPassword, 10);
  await db.query('UPDATE users SET password_hash = $1 WHERE user_id = $2', [newHash, req.user.userId]);

  return success(res, 200, 'Password changed successfully.');
}

module.exports = {
  listUsers,
  getUser,
  approveUser,
  rejectUser,
  setUserStatus,
  changeUserRole,
  deleteUser,
  updateProfile,
  changePassword,
};