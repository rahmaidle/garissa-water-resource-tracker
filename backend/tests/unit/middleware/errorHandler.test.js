const { mockRes } = require('../../helpers/mockExpress');
const { errorHandler, notFoundHandler } = require('../../../src/middleware/errorHandler');
const ApiError = require('../../../src/utils/ApiError');

describe('notFoundHandler', () => {
  it('passes a 404 ApiError to next() naming the missing route', () => {
    const req = { method: 'GET', originalUrl: '/api/does-not-exist' };
    const next = jest.fn();
    notFoundHandler(req, {}, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(404);
    expect(err.message).toContain('GET /api/does-not-exist');
  });
});

describe('errorHandler', () => {
  it('uses the error statusCode and message when present', () => {
    const res = mockRes();
    errorHandler(new ApiError(403, 'Forbidden.'), {}, res, jest.fn());
    expect(res.statusCode).toBe(403);
    expect(res.body.message).toBe('Forbidden.');
    expect(res.body.success).toBe(false);
  });

  it('defaults to 500 for errors with no statusCode', () => {
    const res = mockRes();
    errorHandler(new Error('Something exploded'), {}, res, jest.fn());
    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe('Internal server error.');
  });

  it('translates a Postgres unique-violation (23505) into a 409', () => {
    const res = mockRes();
    const pgError = Object.assign(new Error('duplicate key'), { code: '23505' });
    errorHandler(pgError, {}, res, jest.fn());
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
  });

  it('translates a Postgres foreign-key violation (23503) into a 409', () => {
    const res = mockRes();
    const pgError = Object.assign(new Error('fk violation'), { code: '23503' });
    errorHandler(pgError, {}, res, jest.fn());
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toMatch(/relationship constraint/i);
  });

  it('translates a Postgres invalid-text-representation (22P02) into a 400', () => {
    const res = mockRes();
    const pgError = Object.assign(new Error('invalid input syntax'), { code: '22P02' });
    errorHandler(pgError, {}, res, jest.fn());
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/invalid input format/i);
  });

  it('omits the stack trace in production', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const res = mockRes();
    errorHandler(new Error('boom'), {}, res, jest.fn());
    expect(res.body.stack).toBeUndefined();
    process.env.NODE_ENV = originalEnv;
  });
});
