
const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const { success } = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');
const { logAudit } = require('../utils/audit');
 
const BASE_SELECT = `
  SELECT m.maintenance_id, m.status, m.description, m.cost, m.scheduled_date, m.completed_date,
         m.created_at, m.updated_at,
         wp.water_point_id, wp.name AS water_point_name,
         officer.user_id AS performed_by_id, officer.full_name AS performed_by_name,
         c.complaint_id, c.reference_number
  FROM maintenance m
  JOIN water_points wp ON m.water_point_id = wp.water_point_id
  LEFT JOIN users officer ON m.performed_by = officer.user_id
  LEFT JOIN complaints c ON m.complaint_id = c.complaint_id
`;
 
// POST /api/maintenance (admin, field_officer)
async function createMaintenance(req, res) {
  const { waterPointId, complaintId, description, cost, scheduledDate, status } = req.body;
 
  const { rows } = await db.query(
    `INSERT INTO maintenance (water_point_id, performed_by, complaint_id, description, cost, scheduled_date, status)
     VALUES ($1,$2,$3,$4,$5,$6,COALESCE($7,'Scheduled')) RETURNING maintenance_id`,
    [waterPointId, req.user.userId, complaintId || null, description, cost || null, scheduledDate || null, status || null]
  );
 
  // If tied to maintenance being done now, reflect on water point status
  if (status === 'In Progress') {
    await db.query(`UPDATE water_points SET status = 'Under Maintenance' WHERE water_point_id = $1`, [waterPointId]);
  }
 
  await logAudit({ userId: req.user.userId, action: 'CREATE_MAINTENANCE', entityType: 'maintenance', entityId: rows[0].maintenance_id, ipAddress: req.ip });
 
  const { rows: full } = await db.query(`${BASE_SELECT} WHERE m.maintenance_id = $1`, [rows[0].maintenance_id]);
  return success(res, 201, 'Maintenance record created.', full[0]);
}
 
// GET /api/maintenance
async function listMaintenance(req, res) {
  const { page, limit, offset } = getPagination(req.query);
  const { status, waterPointId, mine } = req.query;
 
  const conditions = [];
  const params = [];
  let idx = 1;
 
  if (status) { conditions.push(`m.status = $${idx}`); params.push(status); idx++; }
  if (waterPointId) { conditions.push(`m.water_point_id = $${idx}`); params.push(waterPointId); idx++; }
  if (mine === 'true' || req.user.roleName === 'field_officer') {
    conditions.push(`m.performed_by = $${idx}`); params.push(req.user.userId); idx++;
  }
 
  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows: countRows } = await db.query(`SELECT COUNT(*) FROM maintenance m ${whereClause}`, params);
  const { rows } = await db.query(
    `${BASE_SELECT} ${whereClause} ORDER BY m.created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
    [...params, limit, offset]
  );
 
  return success(res, 200, 'Maintenance records retrieved.', rows, buildMeta(page, limit, Number(countRows[0].count)));
}
 
// PATCH /api/maintenance/:id
async function updateMaintenance(req, res) {
  const { status, cost, completedDate, description, performedBy } = req.body;
  const { rows } = await db.query(
    `UPDATE maintenance SET
       status = COALESCE($1, status), cost = COALESCE($2, cost),
       completed_date = COALESCE($3, completed_date), description = COALESCE($4, description),
       performed_by = COALESCE($5, performed_by)
     WHERE maintenance_id = $6 RETURNING maintenance_id, water_point_id, status, performed_by`,
    [status || null, cost ?? null, completedDate || null, description || null, performedBy || null, req.params.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'Maintenance record not found.');
 
  if (status === 'Completed') {
    await db.query(`UPDATE water_points SET status = 'Functional' WHERE water_point_id = $1`, [rows[0].water_point_id]);
  } else if (status === 'In Progress') {
    await db.query(`UPDATE water_points SET status = 'Under Maintenance' WHERE water_point_id = $1`, [rows[0].water_point_id]);
  }
 
  await logAudit({ userId: req.user.userId, action: 'UPDATE_MAINTENANCE', entityType: 'maintenance', entityId: req.params.id, details: { status, performedBy }, ipAddress: req.ip });
  return success(res, 200, 'Maintenance record updated.', rows[0]);
}
 
module.exports = { createMaintenance, listMaintenance, updateMaintenance };
 