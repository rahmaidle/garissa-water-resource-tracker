const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const { success } = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');
const { logAudit } = require('../utils/audit');

const BASE_SELECT = `
  SELECT c.complaint_id, c.reference_number, c.type, c.description, c.status,
         c.latitude, c.longitude, c.resolution_notes, c.resolved_at, c.created_at, c.updated_at,
         reporter.user_id AS reporter_id, reporter.full_name AS reporter_name, reporter.email AS reporter_email,
         officer.user_id AS officer_id, officer.full_name AS officer_name,
         wp.water_point_id, wp.name AS water_point_name,
         l.sub_county, l.ward, l.village,
         COALESCE(
           (SELECT json_agg(json_build_object('imageId', i.image_id, 'url', i.file_url))
            FROM images i WHERE i.entity_type = 'complaint' AND i.entity_id = c.complaint_id),
           '[]'
         ) AS images
  FROM complaints c
  JOIN users reporter ON c.reporter_id = reporter.user_id
  LEFT JOIN users officer ON c.assigned_officer_id = officer.user_id
  LEFT JOIN water_points wp ON c.water_point_id = wp.water_point_id
  LEFT JOIN locations l ON c.location_id = l.location_id
`;

// POST /api/complaints  (public user submits)
async function createComplaint(req, res) {
  const { type, description, waterPointId, subCounty, ward, village, latitude, longitude } = req.body;

  let locationId = null;
  if (subCounty && ward) {
    const { rows: locRows } = await db.query(
      `INSERT INTO locations (county, sub_county, ward, village)
       VALUES ('Garissa', $1, $2, $3)
       ON CONFLICT (sub_county, ward, village) DO UPDATE SET sub_county = EXCLUDED.sub_county
       RETURNING location_id`,
      [subCounty, ward, village || null]
    );
    locationId = locRows[0].location_id;
  }

  const { rows } = await db.query(
    `INSERT INTO complaints (reporter_id, water_point_id, type, description, location_id, latitude, longitude)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     RETURNING complaint_id, reference_number`,
    [req.user.userId, waterPointId || null, type, description, locationId, latitude || null, longitude || null]
  );

  await logAudit({ userId: req.user.userId, action: 'CREATE_COMPLAINT', entityType: 'complaint', entityId: rows[0].complaint_id, ipAddress: req.ip });

  // notify all admins
  const { rows: admins } = await db.query(
    `SELECT u.user_id FROM users u JOIN roles r ON u.role_id = r.role_id WHERE r.role_name = 'admin'`
  );
  for (const admin of admins) {
    await db.query(
      `INSERT INTO notifications (user_id, title, message, type, related_entity_type, related_entity_id)
       VALUES ($1, 'New Complaint Submitted', $2, 'warning', 'complaint', $3)`,
      [admin.user_id, `New ${type} complaint (${rows[0].reference_number}) has been submitted.`, rows[0].complaint_id]
    );
  }

  const { rows: full } = await db.query(`${BASE_SELECT} WHERE c.complaint_id = $1`, [rows[0].complaint_id]);
  return success(res, 201, 'Complaint submitted successfully.', full[0]);
}

// GET /api/complaints - filter, search, paginate
async function listComplaints(req, res) {
  const { page, limit, offset } = getPagination(req.query);
  const { status, type, search, officerId, mine } = req.query;

  const conditions = [];
  const params = [];
  let idx = 1;

  if (req.user.roleName === 'public_user' || mine === 'true') {
    conditions.push(`c.reporter_id = $${idx}`);
    params.push(req.user.userId);
    idx++;
  }
  if (req.user.roleName === 'field_officer') {
    conditions.push(`c.assigned_officer_id = $${idx}`);
    params.push(req.user.userId);
    idx++;
  }
  if (status) {
    conditions.push(`c.status = $${idx}`);
    params.push(status);
    idx++;
  }
  if (type) {
    conditions.push(`c.type = $${idx}`);
    params.push(type);
    idx++;
  }
  if (search) {
    conditions.push(`(c.reference_number ILIKE $${idx} OR c.description ILIKE $${idx})`);
    params.push(`%${search}%`);
    idx++;
  }
  if (officerId && req.user.roleName === 'admin') {
    conditions.push(`c.assigned_officer_id = $${idx}`);
    params.push(officerId);
    idx++;
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows: countRows } = await db.query(`SELECT COUNT(*) FROM complaints c ${whereClause}`, params);
  const { rows } = await db.query(
    `${BASE_SELECT} ${whereClause} ORDER BY c.created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
    [...params, limit, offset]
  );

  return success(res, 200, 'Complaints retrieved.', rows, buildMeta(page, limit, Number(countRows[0].count)));
}

// GET /api/complaints/:id
async function getComplaint(req, res) {
  const { rows } = await db.query(`${BASE_SELECT} WHERE c.complaint_id = $1`, [req.params.id]);
  if (rows.length === 0) throw new ApiError(404, 'Complaint not found.');

  const complaint = rows[0];
  if (req.user.roleName === 'public_user' && complaint.reporter_id !== req.user.userId) {
    throw new ApiError(403, 'You do not have access to this complaint.');
  }
  return success(res, 200, 'Complaint retrieved.', complaint);
}

// GET /api/complaints/track/:referenceNumber - public tracking, no auth required beyond ownership check via reference
async function trackComplaint(req, res) {
  const { rows } = await db.query(`${BASE_SELECT} WHERE c.reference_number = $1`, [req.params.referenceNumber]);
  if (rows.length === 0) throw new ApiError(404, 'No complaint found with that reference number.');
  return success(res, 200, 'Complaint status retrieved.', rows[0]);
}

// PATCH /api/complaints/:id/assign (admin) { officerId }
async function assignComplaint(req, res) {
  const { officerId } = req.body;
  const { rows } = await db.query(
    `UPDATE complaints SET assigned_officer_id = $1, status = 'In Progress' WHERE complaint_id = $2
     RETURNING complaint_id, reference_number`,
    [officerId, req.params.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'Complaint not found.');

  await db.query(
    `INSERT INTO notifications (user_id, title, message, type, related_entity_type, related_entity_id)
     VALUES ($1, 'Complaint Assigned', $2, 'info', 'complaint', $3)`,
    [officerId, `You have been assigned complaint ${rows[0].reference_number}.`, rows[0].complaint_id]
  );

  await logAudit({ userId: req.user.userId, action: 'ASSIGN_COMPLAINT', entityType: 'complaint', entityId: req.params.id, details: { officerId }, ipAddress: req.ip });
  return success(res, 200, 'Complaint assigned successfully.', rows[0]);
}

// PATCH /api/complaints/:id/status (admin, field_officer) { status, resolutionNotes }
async function updateComplaintStatus(req, res) {
  const { status, resolutionNotes } = req.body;
  const resolvedAt = status === 'Resolved' ? new Date() : null;

  const { rows } = await db.query(
    `UPDATE complaints SET status = $1, resolution_notes = COALESCE($2, resolution_notes),
       resolved_at = COALESCE($3, resolved_at)
     WHERE complaint_id = $4 RETURNING complaint_id, reference_number, reporter_id, status`,
    [status, resolutionNotes || null, resolvedAt, req.params.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'Complaint not found.');

  await db.query(
    `INSERT INTO notifications (user_id, title, message, type, related_entity_type, related_entity_id)
     VALUES ($1, 'Complaint Status Updated', $2, 'info', 'complaint', $3)`,
    [rows[0].reporter_id, `Your complaint ${rows[0].reference_number} status is now: ${status}.`, rows[0].complaint_id]
  );

  await logAudit({ userId: req.user.userId, action: 'UPDATE_COMPLAINT_STATUS', entityType: 'complaint', entityId: req.params.id, details: { status }, ipAddress: req.ip });
  return success(res, 200, 'Complaint status updated.', rows[0]);
}

// POST /api/complaints/:id/images
async function addComplaintImages(req, res) {
  const { id } = req.params;
  const { rows: c } = await db.query('SELECT complaint_id FROM complaints WHERE complaint_id = $1', [id]);
  if (c.length === 0) throw new ApiError(404, 'Complaint not found.');
  if (!req.files || req.files.length === 0) throw new ApiError(400, 'No images uploaded.');

  const inserted = [];
  for (const file of req.files) {
    const fileUrl = `/uploads/${file.filename}`;
    const { rows } = await db.query(
      `INSERT INTO images (entity_type, entity_id, file_url, uploaded_by)
       VALUES ('complaint', $1, $2, $3) RETURNING image_id, file_url`,
      [id, fileUrl, req.user.userId]
    );
    inserted.push(rows[0]);
  }
  return success(res, 201, 'Images uploaded successfully.', inserted);
}

module.exports = {
  createComplaint,
  listComplaints,
  getComplaint,
  trackComplaint,
  assignComplaint,
  updateComplaintStatus,
  addComplaintImages,
};
