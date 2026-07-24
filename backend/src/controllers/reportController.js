const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const { Parser } = require('json2csv');
const db = require('../config/db');
const ApiError = require('../utils/ApiError');

// Shared: pull rows for a given report type + date range
async function fetchReportData(reportType, from, to) {
  const range = from && to ? 'AND created_at BETWEEN $1 AND $2' : '';
  const params = from && to ? [from, to] : [];

  switch (reportType) {
    case 'water_usage': {
      const { rows } = await db.query(`
        SELECT wp.name, wp.type, wp.status, wp.water_level_percent, wp.capacity_liters,
               l.sub_county, l.ward
        FROM water_points wp JOIN locations l ON wp.location_id = l.location_id
        WHERE TRUE ${range.replace('created_at', 'wp.created_at')}
        ORDER BY wp.name
      `, params);
      return { title: 'Water Usage Report', columns: ['name', 'type', 'status', 'water_level_percent', 'capacity_liters', 'sub_county', 'ward'], rows };
    }
    case 'complaint': {
      const { rows } = await db.query(`
        SELECT reference_number, type, status, description, created_at, resolved_at
        FROM complaints WHERE TRUE ${range} ORDER BY created_at DESC
      `, params);
      return { title: 'Complaint Report', columns: ['reference_number', 'type', 'status', 'description', 'created_at', 'resolved_at'], rows };
    }
    case 'maintenance': {
      const { rows } = await db.query(`
        SELECT m.maintenance_id, wp.name AS water_point_name, m.status, m.description, m.cost,
               m.scheduled_date, m.completed_date
        FROM maintenance m JOIN water_points wp ON m.water_point_id = wp.water_point_id
        WHERE TRUE ${range.replace('created_at', 'm.created_at')} ORDER BY m.created_at DESC
      `, params);
      return { title: 'Maintenance Report', columns: ['water_point_name', 'status', 'description', 'cost', 'scheduled_date', 'completed_date'], rows };
    }
    case 'daily':
    case 'weekly':
    case 'monthly':
    case 'yearly': {
      const { rows } = await db.query(`
        SELECT wp.name, wp.status, wp.water_level_percent, l.sub_county, l.ward
        FROM water_points wp JOIN locations l ON wp.location_id = l.location_id
        ORDER BY wp.name
      `);
      return { title: `${reportType[0].toUpperCase()}${reportType.slice(1)} Water Points Summary`, columns: ['name', 'status', 'water_level_percent', 'sub_county', 'ward'], rows };
    }
    default:
      throw new ApiError(400, 'Unsupported report type.');
  }
}

// GET /api/reports/export?type=complaint&format=pdf&from=2026-01-01&to=2026-07-01
async function exportReport(req, res) {
  const { type = 'water_usage', format = 'pdf', from, to } = req.query;
  const { title, columns, rows } = await fetchReportData(type, from, to);

  if (rows.length === 0) {
    // still produce an empty file rather than error, so exports never silently fail
  }

  if (format === 'csv') {
    const parser = new Parser({ fields: columns });
    const csv = parser.parse(rows);
    res.header('Content-Type', 'text/csv');
    res.attachment(`${type}_report.csv`);
    return res.send(csv);
  }

  if (format === 'excel') {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(title.substring(0, 31));
    sheet.columns = columns.map((c) => ({ header: c.replace(/_/g, ' ').toUpperCase(), key: c, width: 22 }));
    sheet.addRows(rows);
    sheet.getRow(1).font = { bold: true };
    res.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.attachment(`${type}_report.xlsx`);
    await workbook.xlsx.write(res);
    return res.end();
  }

  // default: pdf
  const doc = new PDFDocument({ margin: 40 });
  res.header('Content-Type', 'application/pdf');
  res.attachment(`${type}_report.pdf`);
  doc.pipe(res);

  doc.fontSize(18).text('Garissa Water Resource Tracker', { align: 'center' });
  doc.fontSize(14).text(title, { align: 'center' });
  doc.moveDown();
  doc.fontSize(9).fillColor('gray').text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
  doc.moveDown(1.5);

  const colWidth = (doc.page.width - 80) / columns.length;
  let y = doc.y;
  doc.fontSize(9).fillColor('black');
  columns.forEach((col, i) => {
    doc.text(col.replace(/_/g, ' ').toUpperCase(), 40 + i * colWidth, y, { width: colWidth });
  });
  doc.moveDown();
  y = doc.y;
  doc.moveTo(40, y).lineTo(doc.page.width - 40, y).stroke();
  doc.moveDown(0.5);

  rows.forEach((row) => {
    if (doc.y > doc.page.height - 60) doc.addPage();
    const rowY = doc.y;
    columns.forEach((col, i) => {
      doc.text(String(row[col] ?? '-'), 40 + i * colWidth, rowY, { width: colWidth });
    });
    doc.moveDown();
  });

  doc.end();
}

// POST /api/reports/log - record that a report was generated (for the reports table / audit trail)
async function logReport(req, res) {
  const { reportType, format, parameters } = req.body;
  const { rows } = await db.query(
    `INSERT INTO reports (generated_by, report_type, format, parameters) VALUES ($1,$2,$3,$4) RETURNING report_id`,
    [req.user.userId, reportType, format, parameters ? JSON.stringify(parameters) : null]
  );
  res.status(201).json({ success: true, message: 'Report logged.', data: rows[0] });
}

module.exports = { exportReport, logReport };
