const app = require('./app');
const config = require('./config/env');
const db = require('./config/db');

async function start() {
  try {
    await db.query('SELECT 1');
    console.log('Database connection established.');
  } catch (err) {
    console.error('Failed to connect to database:', err.message);
    process.exit(1);
  }

  app.listen(config.port, () => {
    console.log(`GWRT API server running on port ${config.port} [${config.env}]`);
  });
}

start();
