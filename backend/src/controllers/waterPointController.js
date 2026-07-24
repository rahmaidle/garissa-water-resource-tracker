const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const { success } = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');
const { logAudit } = require('../utils/audit');

const BASE_SELECT = `
  SELECT wp.water_point_id, wp.name, wp.latitude, wp.longitude, wp.type, wp.status,
         wp.water_level_percent, wp.capacity_liters, wp.current_availability, wp.owner,
         wp.description, wp.created_at, wp.updated_at,
         l.location_id, l.county, l.sub_county, l.ward, l.village,
         officer.user_id AS officer_id, officer.full_name AS officer_name,
         COALESCE(
           (SELECT json_agg(json_build_object('imageId', i.image_id, 'url', i.file_url))
            FROM images i WHERE i.entity_type = 'water_point' AND i.entity_id = wp.water_point_id),
           '[]'
         ) AS images
  FROM water_points wp
  JOIN locations l ON wp.location_id = l.location_id
  LEFT JOIN users officer ON wp.assigned_officer_id = officer.user_id
`;

// GET /api/water-points  - search, filter, paginate
async function listWaterPoints(req, res) {
  const { page, limit, offset } = getPagination(req.query);
  const { search, type, status, subCounty, ward, officerId } = req.query;

  const conditions = [];
  const params = [];
  let idx = 1;

  if (search) {
    conditions.push(`(wp.name ILIKE $${idx} OR l.village ILIKE $${idx} OR l.ward ILIKE $${idx})`);
    params.push(`%${search}%`);
    idx++;
  }
  if (type) {
    conditions.push(`wp.type = $${idx}`);
    params.push(type);
    idx++;
  }
  if (status) {
    conditions.push(`wp.status = $${idx}`);
    params.push(status);
    idx++;
  }
  if (subCounty) {
    conditions.push(`l.sub_county = $${idx}`);
    params.push(subCounty);
    idx++;
  }
  if (ward) {
    conditions.push(`l.ward = $${idx}`);
    params.push(ward);
    idx++;
  }
  if (officerId) {
    conditions.push(`wp.assigned_officer_id = $${idx}`);
    params.push(officerId);
    idx++;
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows: countRows } = await db.query(
    `SELECT COUNT(*) FROM water_points wp JOIN locations l ON wp.location_id = l.location_id ${whereClause}`,
    params
  );

  const { rows } = await db.query(
    `${BASE_SELECT} ${whereClause} ORDER BY wp.created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
    [...params, limit, offset]
  );

  return success(res, 200, 'Water points retrieved.', rows, buildMeta(page, limit, Number(countRows[0].count)));
}

// GET /api/water-points/:id
async function getWaterPoint(req, res) {
  const { rows } = await db.query(`${BASE_SELECT} WHERE wp.water_point_id = $1`, [req.params.id]);
  if (rows.length === 0) throw new ApiError(404, 'Water point not found.');
  return success(res, 200, 'Water point retrieved.', rows[0]);
}

// POST /api/water-points  (admin only)
async function createWaterPoint(req, res) {
  const {
    name, subCounty, ward, village, latitude, longitude, type, status,
    waterLevelPercent, capacityLiters, currentAvailability, owner, description, assignedOfficerId,
  } = req.body;

  // find or create location
  const { rows: locRows } = await db.query(
    `INSERT INTO locations (county, sub_county, ward, village)
     VALUES ('Garissa', $1, $2, $3)
     ON CONFLICT (sub_county, ward, village) DO UPDATE SET sub_county = EXCLUDED.sub_county
     RETURNING location_id`,
    [subCounty, ward, village || null]
  );

  const { rows } = await db.query(
    `INSERT INTO water_points
       (name, location_id, latitude, longitude, type, status, water_level_percent,
        capacity_liters, current_availability, owner, description, assigned_officer_id, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     RETURNING water_point_id`,
    [
      name, locRows[0].location_id, latitude, longitude, type, status || 'Functional',
      waterLevelPercent ?? null, capacityLiters ?? null, currentAvailability || null,
      owner || null, description || null, assignedOfficerId || null, req.user.userId,
    ]
  );

  await logAudit({ userId: req.user.userId, action: 'CREATE_WATER_POINT', entityType: 'water_point', entityId: rows[0].water_point_id, ipAddress: req.ip });

  const { rows: full } = await db.query(`${BASE_SELECT} WHERE wp.water_point_id = $1`, [rows[0].water_point_id]);
  return success(res, 201, 'Water point created successfully.', full[0]);
}

// PUT /api/water-points/:id (admin only)
async function updateWaterPoint(req, res) {
  const { id } = req.params;
  const { rows: existing } = await db.query('SELECT * FROM water_points WHERE water_point_id = $1', [id]);
  if (existing.length === 0) throw new ApiError(404, 'Water point not found.');

  const {
    name, subCounty, ward, village, latitude, longitude, type, status,
    waterLevelPercent, capacityLiters, currentAvailability, owner, description, assignedOfficerId,
  } = req.body;

  let locationId = existing[0].location_id;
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

  await db.query(
    `UPDATE water_points SET
       name = COALESCE($1, name),
       location_id = $2,
       latitude = COALESCE($3, latitude),
       longitude = COALESCE($4, longitude),
       type = COALESCE($5, type),
       status = COALESCE($6, status),
       water_level_percent = COALESCE($7, water_level_percent),
       capacity_liters = COALESCE($8, capacity_liters),
       current_availability = COALESCE($9, current_availability),
       owner = COALESCE($10, owner),
       description = COALESCE($11, description),
       assigned_officer_id = COALESCE($12, assigned_officer_id)
     WHERE water_point_id = $13`,
    [
      name || null, locationId, latitude ?? null, longitude ?? null, type || null, status || null,
      waterLevelPercent ?? null, capacityLiters ?? null, currentAvailability || null,
      owner || null, description || null, assignedOfficerId || null, id,
    ]
  );

  // Only record status/level in the audit details when they actually changed, so the
  // water point's history timeline isn't cluttered with no-op entries from unrelated edits.
  const auditDetails = {};
  if (status && status !== existing[0].status) {
    auditDetails.status = { from: existing[0].status, to: status };
  }
  if (waterLevelPercent != null && Number(waterLevelPercent) !== existing[0].water_level_percent) {
    auditDetails.waterLevelPercent = { from: existing[0].water_level_percent, to: Number(waterLevelPercent) };
  }

  await logAudit({
    userId: req.user.userId,
    action: 'UPDATE_WATER_POINT',
    entityType: 'water_point',
    entityId: id,
    details: Object.keys(auditDetails).length ? auditDetails : null,
    ipAddress: req.ip,
  });

  const { rows: full } = await db.query(`${BASE_SELECT} WHERE wp.water_point_id = $1`, [id]);
  return success(res, 200, 'Water point updated successfully.', full[0]);
}

// PATCH /api/water-points/:id/status - field officers update status/level from the field
async function updateWaterPointStatus(req, res) {
  const { id } = req.params;
  const { status, waterLevelPercent, currentAvailability, notes } = req.body;
  const trimmedNotes = typeof notes === 'string' ? notes.trim() : '';

  const { rows: existing } = await db.query(
    'SELECT status, water_level_percent FROM water_points WHERE water_point_id = $1',
    [id]
  );
  if (existing.length === 0) throw new ApiError(404, 'Water point not found.');

  const { rows } = await db.query(
    `UPDATE water_points SET
       status = COALESCE($1, status),
       water_level_percent = COALESCE($2, water_level_percent),
       current_availability = COALESCE($3, current_availability)
     WHERE water_point_id = $4
     RETURNING water_point_id, name, status`,
    [status || null, waterLevelPercent ?? null, currentAvailability || null, id]
  );

  const auditDetails = {};
  if (status && status !== existing[0].status) {
    auditDetails.status = { from: existing[0].status, to: status };
  }
  if (waterLevelPercent != null && Number(waterLevelPercent) !== existing[0].water_level_percent) {
    auditDetails.waterLevelPercent = { from: existing[0].water_level_percent, to: Number(waterLevelPercent) };
  }
  // Field reports are freeform notes from the officer (e.g. "pump making noise, needs a part").
  // They don't map to a column on water_points, so they're only ever recorded in the audit
  // trail — same mechanism already used for status/water-level changes.
  if (trimmedNotes) {
    auditDetails.notes = trimmedNotes;
  }

  await logAudit({
    userId: req.user.userId,
    action: 'UPDATE_WATER_POINT_STATUS',
    entityType: 'water_point',
    entityId: id,
    details: Object.keys(auditDetails).length ? auditDetails : null,
    ipAddress: req.ip,
  });
  return success(res, 200, 'Water point status updated.', rows[0]);
}

// POST /api/water-points/:id/images - field officer/admin uploads images
async function addWaterPointImages(req, res) {
  const { id } = req.params;
  const { rows: wp } = await db.query('SELECT water_point_id FROM water_points WHERE water_point_id = $1', [id]);
  if (wp.length === 0) throw new ApiError(404, 'Water point not found.');

  if (!req.files || req.files.length === 0) throw new ApiError(400, 'No images uploaded.');

  const inserted = [];
  for (const file of req.files) {
    const fileUrl = `/uploads/${file.filename}`;
    const { rows } = await db.query(
      `INSERT INTO images (entity_type, entity_id, file_url, uploaded_by)
       VALUES ('water_point', $1, $2, $3) RETURNING image_id, file_url`,
      [id, fileUrl, req.user.userId]
    );
    inserted.push(rows[0]);
  }

  return success(res, 201, 'Images uploaded successfully.', inserted);
}

// DELETE /api/water-points/:id (admin only)
async function deleteWaterPoint(req, res) {
  const { rows } = await db.query('DELETE FROM water_points WHERE water_point_id = $1 RETURNING water_point_id', [req.params.id]);
  if (rows.length === 0) throw new ApiError(404, 'Water point not found.');

  await logAudit({ userId: req.user.userId, action: 'DELETE_WATER_POINT', entityType: 'water_point', entityId: req.params.id, ipAddress: req.ip });
  return success(res, 200, 'Water point deleted successfully.');
}

// GET /api/water-points/:id/history - status/water-level timeline (from audit_logs) + maintenance history
async function getWaterPointHistory(req, res) {
  const { id } = req.params;
  const { rows: wp } = await db.query('SELECT water_point_id FROM water_points WHERE water_point_id = $1', [id]);
  if (wp.length === 0) throw new ApiError(404, 'Water point not found.');

  const { rows: auditRows } = await db.query(
    `SELECT al.audit_id, al.action, al.details, al.created_at, u.full_name AS changed_by
     FROM audit_logs al
     LEFT JOIN users u ON al.user_id = u.user_id
     WHERE al.entity_type = 'water_point'
       AND al.entity_id = $1
       AND al.action IN ('CREATE_WATER_POINT', 'UPDATE_WATER_POINT', 'UPDATE_WATER_POINT_STATUS')
     ORDER BY al.created_at DESC
     LIMIT 100`,
    [id]
  );

  // Only entries that actually changed status and/or water level count as "history" —
  // e.g. an admin editing just the description shouldn't appear in this timeline.
  const statusHistory = [];
  const waterLevelHistory = [];
  const reportsHistory = [];
  for (const row of auditRows) {
    const details = row.details || {};
    if (details.status) {
      statusHistory.push({
        from: details.status.from,
        to: details.status.to,
        changedBy: row.changed_by,
        changedAt: row.created_at,
      });
    }
    if (details.waterLevelPercent) {
      waterLevelHistory.push({
        from: details.waterLevelPercent.from,
        to: details.waterLevelPercent.to,
        changedBy: row.changed_by,
        changedAt: row.created_at,
      });
    }
    if (details.notes) {
      reportsHistory.push({
        notes: details.notes,
        reportedBy: row.changed_by,
        reportedAt: row.created_at,
      });
    }
  }

  const { rows: maintenanceHistory } = await db.query(
    `SELECT m.maintenance_id, m.status, m.description, m.cost, m.scheduled_date, m.completed_date, m.created_at,
            officer.full_name AS performed_by_name
     FROM maintenance m
     LEFT JOIN users officer ON m.performed_by = officer.user_id
     WHERE m.water_point_id = $1
     ORDER BY m.created_at DESC
     LIMIT 50`,
    [id]
  );

  return success(res, 200, 'Water point history retrieved.', { statusHistory, waterLevelHistory, reportsHistory, maintenanceHistory });
}

// GET /api/water-points/nearby?lat=&lng=&radiusKm=
async function getNearbyWaterPoints(req, res) {
  const { lat, lng, radiusKm = 10 } = req.query;
  if (!lat || !lng) throw new ApiError(400, 'lat and lng query parameters are required.');

  // Haversine formula distance in km
  const { rows } = await db.query(
    `SELECT wp.water_point_id, wp.name, wp.latitude, wp.longitude, wp.type, wp.status,
            wp.current_availability,
            (6371 * acos(
              cos(radians($1)) * cos(radians(wp.latitude)) *
              cos(radians(wp.longitude) - radians($2)) +
              sin(radians($1)) * sin(radians(wp.latitude))
            )) AS distance_km
     FROM water_points wp
     WHERE wp.status = 'Functional'
     HAVING (6371 * acos(
              cos(radians($1)) * cos(radians(wp.latitude)) *
              cos(radians(wp.longitude) - radians($2)) +
              sin(radians($1)) * sin(radians(wp.latitude))
            )) <= $3
     GROUP BY wp.water_point_id
     ORDER BY distance_km ASC
     LIMIT 50`,
    [lat, lng, radiusKm]
  );

  return success(res, 200, 'Nearby water points retrieved.', rows);
}

// GET /api/water-points/assigned - field officer's own assigned points
async function getAssignedWaterPoints(req, res) {
  const { rows } = await db.query(`${BASE_SELECT} WHERE wp.assigned_officer_id = $1 ORDER BY wp.updated_at DESC`, [req.user.userId]);
  return success(res, 200, 'Assigned water points retrieved.', rows);
}

module.exports = {
  listWaterPoints,
  getWaterPoint,
  createWaterPoint,
  updateWaterPoint,
  updateWaterPointStatus,
  addWaterPointImages,
  deleteWaterPoint,
  getNearbyWaterPoints,
  getAssignedWaterPoints,
  getWaterPointHistory,
};