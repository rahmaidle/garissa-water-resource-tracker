const nodemailer = require('nodemailer');
const config = require('../config/env');

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: Number(config.smtp.port) === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.password } : undefined,
    });
  }
  return transporter;
}

// Fails silently in dev if SMTP isn't configured, logs to console instead.
async function sendEmail({ to, subject, html }) {
  if (!config.smtp.host || !config.smtp.user) {
    console.log(`[mailer] SMTP not configured. Would have sent to ${to}: ${subject}`);
    return;
  }
  try {
    await getTransporter().sendMail({ from: config.smtp.from, to, subject, html });
  } catch (err) {
    console.error('[mailer] Failed to send email:', err.message);
  }
}

module.exports = { sendEmail };
