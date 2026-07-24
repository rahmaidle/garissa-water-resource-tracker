const db = require('../config/db');
const { success } = require('../utils/ApiResponse');

// GET /api/dashboard/stats - summary cards
async function getStats(req, res) {
  const [wpTotals, userTotals, complaintTotals] = await Promise.all([
    db.query(`
      SELECT COUNT(*) AS total,
             COUNT(*) FILTER (WHERE status = 'Functional') AS active,
             COUNT(*) FILTER (WHERE status IN ('Dry','Damaged','Under Maintenance')) AS inactive
      FROM water_points
    `),
    db.query(`SELECT COUNT(*) AS total FROM users WHERE is_approved = TRUE`),
    db.query(`
      SELECT COUNT(*) AS total,
             COUNT(*) FILTER (WHERE status = 'Pending') AS pending,
             COUNT(*) FILTER (WHERE status = 'Resolved') AS resolved
      FROM complaints
    `),
  ]);

  const { rows: availabilityRows } = await db.query(`
    SELECT ROUND(AVG(water_level_percent)) AS avg_availability FROM water_points WHERE water_level_percent IS NOT NULL
  `);

  return success(res, 200, 'Dashboard statistics retrieved.', {
    waterPoints: {
      total: Number(wpTotals.rows[0].total),
      active: Number(wpTotals.rows[0].active),
      inactive: Number(wpTotals.rows[0].inactive),
    },
    registeredUsers: Number(userTotals.rows[0].total),
    complaints: {
      total: Number(complaintTotals.rows[0].total),
      pending: Number(complaintTotals.rows[0].pending),
      resolved: Number(complaintTotals.rows[0].resolved),
    },
    averageWaterAvailability: Number(availabilityRows[0].avg_availability) || 0,
  });
}

// GET /api/dashboard/recent-activity
async function getRecentActivity(req, res) {
  const { rows } = await db.query(`
    SELECT al.audit_id, al.action, al.entity_type, al.entity_id, al.created_at,
           u.full_name AS user_name
    FROM audit_logs al
    LEFT JOIN users u ON al.user_id = u.user_id
    ORDER BY al.created_at DESC
    LIMIT 20
  `);
  return success(res, 200, 'Recent activity retrieved.', rows);
}

// GET /api/dashboard/charts/water-points-by-status
async function chartWaterPointsByStatus(req, res) {
  const { rows } = await db.query(`SELECT status, COUNT(*) AS count FROM water_points GROUP BY status`);
  return success(res, 200, 'Chart data retrieved.', rows);
}

// GET /api/dashboard/charts/water-points-by-type
async function chartWaterPointsByType(req, res) {
  const { rows } = await db.query(`SELECT type, COUNT(*) AS count FROM water_points GROUP BY type`);
  return success(res, 200, 'Chart data retrieved.', rows);
}

// GET /api/dashboard/charts/complaint-trends?months=6
async function chartComplaintTrends(req, res) {
  const months = Math.min(Number(req.query.months) || 6, 24);
  const { rows } = await db.query(`
    SELECT TO_CHAR(date_trunc('month', created_at), 'YYYY-MM') AS month, COUNT(*) AS count
    FROM complaints
    WHERE created_at >= NOW() - ($1 || ' months')::INTERVAL
    GROUP BY 1 ORDER BY 1
  `, [months]);
  return success(res, 200, 'Chart data retrieved.', rows);
}

// GET /api/dashboard/charts/complaints-by-type
async function chartComplaintsByType(req, res) {
  const { rows } = await db.query(`SELECT type, COUNT(*) AS count FROM complaints GROUP BY type`);
  return success(res, 200, 'Chart data retrieved.', rows);
}

// GET /api/dashboard/charts/maintenance-trends?months=6
async function chartMaintenanceTrends(req, res) {
  const months = Math.min(Number(req.query.months) || 6, 24);
  const { rows } = await db.query(`
    SELECT TO_CHAR(date_trunc('month', created_at), 'YYYY-MM') AS month, COUNT(*) AS count,
           COALESCE(SUM(cost), 0) AS total_cost
    FROM maintenance
    WHERE created_at >= NOW() - ($1 || ' months')::INTERVAL
    GROUP BY 1 ORDER BY 1
  `, [months]);
  return success(res, 200, 'Chart data retrieved.', rows);
}

// GET /api/dashboard/charts/user-registrations?months=6
async function chartUserRegistrations(req, res) {
  const months = Math.min(Number(req.query.months) || 6, 24);
  const { rows } = await db.query(`
    SELECT TO_CHAR(date_trunc('month', created_at), 'YYYY-MM') AS month, COUNT(*) AS count
    FROM users
    WHERE created_at >= NOW() - ($1 || ' months')::INTERVAL
    GROUP BY 1 ORDER BY 1
  `, [months]);
  return success(res, 200, 'Chart data retrieved.', rows);
}

// GET /api/dashboard/charts/water-points-distribution - by sub-county
async function chartWaterPointsDistribution(req, res) {
  const { rows } = await db.query(`
    SELECT l.sub_county, COUNT(*) AS count
    FROM water_points wp JOIN locations l ON wp.location_id = l.location_id
    GROUP BY l.sub_county ORDER BY count DESC
  `);
  return success(res, 200, 'Chart data retrieved.', rows);
}

module.exports = {
  getStats,
  getRecentActivity,
  chartWaterPointsByStatus,
  chartWaterPointsByType,
  chartComplaintTrends,
  chartComplaintsByType,
  chartMaintenanceTrends,
  chartUserRegistrations,
  chartWaterPointsDistribution,
};
