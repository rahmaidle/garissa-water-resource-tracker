const db = require('../config/db');
const { success } = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');

// GET /api/notifications
async function listNotifications(req, res) {
  const { page, limit, offset } = getPagination(req.query);
  const { unreadOnly } = req.query;

  const whereClause = unreadOnly === 'true'
    ? 'WHERE user_id = $1 AND is_read = FALSE'
    : 'WHERE user_id = $1';

  const { rows: countRows } = await db.query(`SELECT COUNT(*) FROM notifications ${whereClause}`, [req.user.userId]);
  const { rows } = await db.query(
    `SELECT * FROM notifications ${whereClause} ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
    [req.user.userId, limit, offset]
  );

  return success(res, 200, 'Notifications retrieved.', rows, buildMeta(page, limit, Number(countRows[0].count)));
}

// PATCH /api/notifications/:id/read
async function markAsRead(req, res) {
  await db.query('UPDATE notifications SET is_read = TRUE WHERE notification_id = $1 AND user_id = $2', [
    req.params.id,
    req.user.userId,
  ]);
  return success(res, 200, 'Notification marked as read.');
}

// PATCH /api/notifications/read-all
async function markAllAsRead(req, res) {
  await db.query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1', [req.user.userId]);
  return success(res, 200, 'All notifications marked as read.');
}

module.exports = { listNotifications, markAsRead, markAllAsRead };
