const request = require('supertest');

// app.js only touches the DB when a route handler queries it. The health check
// and 404 handler don't, so we can exercise the real app without a live database.
const app = require('../../src/app');

describe('GET /api/health', () => {
  it('responds with 200 and a running message', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/running/i);
  });
});

describe('unknown routes', () => {
  it('responds with a 404 JSON error for an unmatched route', async () => {
    const res = await request(app).get('/api/this-route-does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe('security headers', () => {
  it('sets Helmet security headers on responses', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});

describe('protected routes without a token', () => {
  it('rejects /api/users with 401 when no Authorization header is sent', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(401);
  });

  it('rejects /api/dashboard/stats with 401 when no Authorization header is sent', async () => {
    const res = await request(app).get('/api/dashboard/stats');
    expect(res.status).toBe(401);
  });
});

describe('input validation on public endpoints', () => {
  it('rejects registration with an invalid email before touching the database', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Test User',
      email: 'not-an-email',
      password: 'Password123',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects login with a missing password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'user@example.com' });
    expect(res.status).toBe(400);
  });
});
