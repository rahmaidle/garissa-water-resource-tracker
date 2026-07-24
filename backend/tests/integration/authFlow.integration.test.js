// These tests hit a REAL PostgreSQL database — they are skipped by default so
// `npm test` works out of the box with no infrastructure. To run them:
//
//   1. Start a disposable test database:
//        docker compose -f docker-compose.test.yml up -d
//   2. Point the backend at it and migrate:
//        DB_NAME=gwrt_test_db npm run migrate
//   3. Run integration tests:
//        RUN_INTEGRATION_TESTS=true DB_NAME=gwrt_test_db npm test -- integration
//
const request = require('supertest');

const describeIfIntegration = process.env.RUN_INTEGRATION_TESTS === 'true' ? describe : describe.skip;

describeIfIntegration('Auth flow (integration)', () => {
  let app;
  let db;
  const uniqueEmail = `test.${Date.now()}@gwrt.go.ke`;

  beforeAll(() => {
    app = require('../../src/app');
    db = require('../../src/config/db');
  });

  afterAll(async () => {
    // Clean up the user this test created so the suite is re-runnable.
    await db.query('DELETE FROM users WHERE email = $1', [uniqueEmail]);
    await db.pool.end();
  });

  it('registers a new public user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Integration Test User',
      email: uniqueEmail,
      phone: '+254711000000',
      password: 'Password123',
      role: 'public_user',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.email).toBe(uniqueEmail);
  });

  it('rejects a duplicate registration with the same email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Integration Test User',
      email: uniqueEmail,
      phone: '+254711000001',
      password: 'Password123',
      role: 'public_user',
    });
    expect(res.status).toBe(409);
  });

  it('logs in with the newly created account (public users are auto-approved)', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: uniqueEmail,
      password: 'Password123',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toEqual(expect.any(String));

    // Follow up with an authenticated request using the returned token.
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${res.body.data.accessToken}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe(uniqueEmail);
  });

  it('rejects login with the wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: uniqueEmail,
      password: 'wrong-password',
    });
    expect(res.status).toBe(401);
  });
});
