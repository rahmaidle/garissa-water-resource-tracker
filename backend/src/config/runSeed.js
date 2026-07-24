const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const db = require('./db');

const DEMO_PASSWORD = 'Password123!';

const DEMO_USERS = [
  { fullName: 'System Administrator', email: 'admin@gwrt.go.ke', phone: '+254700000001', role: 'admin' },
  { fullName: 'Ahmed Field Officer', email: 'officer1@gwrt.go.ke', phone: '+254700000002', role: 'field_officer' },
  { fullName: 'Fatuma Public User', email: 'public1@gwrt.go.ke', phone: '+254700000003', role: 'public_user' },
];

async function seedUsers() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const user of DEMO_USERS) {
    const { rows: existing } = await db.query('SELECT user_id FROM users WHERE email = $1', [user.email]);
    if (existing.length > 0) {
      console.log(`Demo user already exists, skipping: ${user.email}`);
      continue;
    }
    const { rows: roleRows } = await db.query('SELECT role_id FROM roles WHERE role_name = $1', [user.role]);
    if (roleRows.length === 0) throw new Error(`Role not found: ${user.role}. Run migrations first.`);

    await db.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role_id, is_active, is_approved, is_email_verified)
       VALUES ($1, $2, $3, $4, $5, TRUE, TRUE, TRUE)`,
      [user.fullName, user.email, user.phone, passwordHash, roleRows[0].role_id]
    );
    console.log(`Seeded demo user: ${user.email}`);
  }
}

async function seed() {
  await seedUsers();

  const sqlPath = path.join(__dirname, '..', '..', 'seed', 'seed.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  await db.query(sql);

  console.log('Database seeded successfully.');
  console.log(`Demo accounts use the password: ${DEMO_PASSWORD}`);
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seeding failed:', err.message);
  process.exit(1);
});
