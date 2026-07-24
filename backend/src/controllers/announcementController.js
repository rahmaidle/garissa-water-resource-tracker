const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const { success } = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');

async function listAnnouncements(req, res) {
  const { page, limit, offset } = getPagination(req.query);
  const { rows: countRows } = await db.query('SELECT COUNT(*) FROM announcements WHERE is_active = TRUE');
  const { rows } = await db.query(
    `SELECT a.*, u.full_name AS created_by_name FROM announcements a
     LEFT JOIN users u ON a.created_by = u.user_id
     WHERE a.is_active = TRUE ORDER BY a.created_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return success(res, 200, 'Announcements retrieved.', rows, buildMeta(page, limit, Number(countRows[0].count)));
}

async function createAnnouncement(req, res) {
  const { title, content } = req.body;
  const { rows } = await db.query(
    'INSERT INTO announcements (title, content, created_by) VALUES ($1,$2,$3) RETURNING *',
    [title, content, req.user.userId]
  );
  return success(res, 201, 'Announcement created.', rows[0]);
}

async function updateAnnouncement(req, res) {
  const { title, content, isActive } = req.body;
  const { rows } = await db.query(
    `UPDATE announcements SET title = COALESCE($1,title), content = COALESCE($2,content),
     is_active = COALESCE($3,is_active) WHERE announcement_id = $4 RETURNING *`,
    [title || null, content || null, isActive ?? null, req.params.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'Announcement not found.');
  return success(res, 200, 'Announcement updated.', rows[0]);
}

async function deleteAnnouncement(req, res) {
  const { rows } = await db.query('DELETE FROM announcements WHERE announcement_id = $1 RETURNING announcement_id', [req.params.id]);
  if (rows.length === 0) throw new ApiError(404, 'Announcement not found.');
  return success(res, 200, 'Announcement deleted.');
}

module.exports = { listAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement };
