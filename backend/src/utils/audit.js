const db = require('../config/db');

async function logAudit({ userId, action, entityType, entityId, details, ipAddress }) {
  try {
    await db.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, action, entityType || null, entityId || null, details ? JSON.stringify(details) : null, ipAddress || null]
    );
  } catch (err) {
    console.error('Failed to write audit log:', err.message);
  }
}

module.exports = { logAudit };
