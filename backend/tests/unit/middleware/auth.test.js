const jwt = require('jsonwebtoken');
const { createMockDb } = require('../../helpers/mockDb');
const { mockReq, mockRes } = require('../../helpers/mockExpress');

const mockDb = createMockDb();
jest.mock('../../../src/config/db', () => mockDb);

const config = require('../../../src/config/env');
const { authenticate, authorize } = require('../../../src/middleware/auth');
const ApiError = require('../../../src/utils/ApiError');

describe('authenticate middleware', () => {
  beforeEach(() => mockDb.reset());

  it('rejects requests with no Authorization header', async () => {
    const req = { headers: {} };
    const next = jest.fn();
    await expect(authenticate(req, mockRes(), next)).rejects.toThrow(ApiError);
  });

  it('rejects a malformed Authorization header', async () => {
    const req = { headers: { authorization: 'NotBearer sometoken' } };
    await expect(authenticate(req, mockRes(), jest.fn())).rejects.toMatchObject({ statusCode: 401 });
  });

  it('rejects an invalid/garbage JWT', async () => {
    const req = { headers: { authorization: 'Bearer not-a-real-token' } };
    await expect(authenticate(req, mockRes(), jest.fn())).rejects.toMatchObject({ statusCode: 401 });
  });

  it('rejects a valid JWT whose user no longer exists', async () => {
    const token = jwt.sign({ userId: 'ghost-user' }, config.jwt.secret);
    mockDb.mockResolveOnce([]); // user lookup returns nothing

    const req = { headers: { authorization: `Bearer ${token}` } };
    await expect(authenticate(req, mockRes(), jest.fn())).rejects.toMatchObject({ statusCode: 401 });
  });

  it('rejects a deactivated user', async () => {
    const token = jwt.sign({ userId: 'user-1' }, config.jwt.secret);
    mockDb.mockResolveOnce([{ user_id: 'user-1', email: 'a@b.com', full_name: 'A', is_active: false, is_approved: true, role_name: 'admin' }]);

    const req = { headers: { authorization: `Bearer ${token}` } };
    await expect(authenticate(req, mockRes(), jest.fn())).rejects.toMatchObject({ statusCode: 403 });
  });

  it('attaches req.user and calls next() for a valid, active user', async () => {
    const token = jwt.sign({ userId: 'user-1' }, config.jwt.secret);
    mockDb.mockResolveOnce([{
      user_id: 'user-1', email: 'admin@gwrt.go.ke', full_name: 'System Admin',
      is_active: true, is_approved: true, role_name: 'admin',
    }]);

    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = jest.fn();
    await authenticate(req, mockRes(), next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toEqual({
      userId: 'user-1',
      email: 'admin@gwrt.go.ke',
      fullName: 'System Admin',
      roleName: 'admin',
      isApproved: true,
    });
  });
});

describe('authorize middleware', () => {
  it('calls next() when the user has an allowed role', () => {
    const req = mockReq({ user: { roleName: 'admin' } });
    const next = jest.fn();
    authorize('admin', 'field_officer')(req, mockRes(), next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('throws a 403 when the user role is not allowed', () => {
    const req = mockReq({ user: { roleName: 'public_user' } });
    expect(() => authorize('admin')(req, mockRes(), jest.fn())).toThrow(ApiError);
    try {
      authorize('admin')(req, mockRes(), jest.fn());
    } catch (err) {
      expect(err.statusCode).toBe(403);
    }
  });

  it('throws a 401 when there is no authenticated user at all', () => {
    const req = mockReq({ user: undefined });
    expect(() => authorize('admin')(req, mockRes(), jest.fn())).toThrow(ApiError);
  });
});
