// Real-DB integration test. See authFlow.integration.test.js for setup instructions.
// Assumes the demo accounts from `npm run seed` exist (admin@gwrt.go.ke / Password123!,
// officer1@gwrt.go.ke / Password123!).
const request = require('supertest');

const describeIfIntegration = process.env.RUN_INTEGRATION_TESTS === 'true' ? describe : describe.skip;

describeIfIntegration('Water points flow (integration)', () => {
  let app;
  let db;
  let adminToken;
  let officerToken;
  let createdWaterPointId;

  beforeAll(async () => {
    app = require('../../src/app');
    db = require('../../src/config/db');

    const adminLogin = await request(app).post('/api/auth/login').send({ email: 'admin@gwrt.go.ke', password: 'Password123!' });
    adminToken = adminLogin.body.data.accessToken;

    const officerLogin = await request(app).post('/api/auth/login').send({ email: 'officer1@gwrt.go.ke', password: 'Password123!' });
    officerToken = officerLogin.body.data.accessToken;
  });

  afterAll(async () => {
    if (createdWaterPointId) {
      await db.query('DELETE FROM water_points WHERE water_point_id = $1', [createdWaterPointId]);
    }
    await db.pool.end();
  });

  it('lets an admin create a new water point', async () => {
    const res = await request(app)
      .post('/api/water-points')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Integration Test Borehole',
        subCounty: 'Garissa Township',
        ward: 'Waberi',
        latitude: -0.46,
        longitude: 39.65,
        type: 'Borehole',
        status: 'Functional',
        waterLevelPercent: 90,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('Integration Test Borehole');
    createdWaterPointId = res.body.data.water_point_id;
  });

  it('is visible on the public listing endpoint with no auth', async () => {
    const res = await request(app).get('/api/water-points').query({ search: 'Integration Test Borehole' });
    expect(res.status).toBe(200);
    expect(res.body.data.some((wp) => wp.water_point_id === createdWaterPointId)).toBe(true);
  });

  it('rejects creation attempts from a field officer (admin-only)', async () => {
    const res = await request(app)
      .post('/api/water-points')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        name: 'Should Not Be Created',
        subCounty: 'Garissa Township',
        ward: 'Waberi',
        latitude: -0.46,
        longitude: 39.65,
        type: 'Borehole',
      });
    expect(res.status).toBe(403);
  });

  it('lets a field officer update the status of a water point', async () => {
    const res = await request(app)
      .patch(`/api/water-points/${createdWaterPointId}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'Damaged', waterLevelPercent: 0 });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Damaged');
  });

  it('reflects the status and water level change in the history endpoint', async () => {
    const res = await request(app)
      .get(`/api/water-points/${createdWaterPointId}/history`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.statusHistory[0]).toMatchObject({ from: 'Functional', to: 'Damaged' });
    expect(res.body.data.waterLevelHistory[0]).toMatchObject({ from: 90, to: 0 });
  });

  it('rejects history requests from a public user', async () => {
    const publicLogin = await request(app).post('/api/auth/login').send({ email: 'public1@gwrt.go.ke', password: 'Password123!' });
    const res = await request(app)
      .get(`/api/water-points/${createdWaterPointId}/history`)
      .set('Authorization', `Bearer ${publicLogin.body.data.accessToken}`);
    expect(res.status).toBe(403);
  });

  it('rejects deletion attempts from a field officer (admin-only)', async () => {
    const res = await request(app)
      .delete(`/api/water-points/${createdWaterPointId}`)
      .set('Authorization', `Bearer ${officerToken}`);
    expect(res.status).toBe(403);
  });

  it('lets an admin delete the water point', async () => {
    const res = await request(app)
      .delete(`/api/water-points/${createdWaterPointId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    createdWaterPointId = null; // already cleaned up
  });
});
