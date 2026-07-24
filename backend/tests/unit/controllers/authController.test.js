const bcrypt = require('bcrypt');
const { createMockDb } = require('../../helpers/mockDb');
const { mockReq, mockRes } = require('../../helpers/mockExpress');

const mockDb = createMockDb();
jest.mock('../../../src/config/db', () => mockDb);

// The mailer hits SMTP; stub it so tests never attempt network I/O.
jest.mock('../../../src/utils/mailer', () => ({ sendEmail: jest.fn().mockResolvedValue(undefined) }));

// logAudit() makes its own db.query() call. register/login currently call it last, so an
// unmocked call would just be swallowed (logAudit catches its own errors) — but mocking it
// keeps these tests robust if that ordering ever changes.
jest.mock('../../../src/utils/audit', () => ({ logAudit: jest.fn().mockResolvedValue(undefined) }));

const authController = require('../../../src/controllers/authController');
const ApiError = require('../../../src/utils/ApiError');
const { sendEmail } = require('../../../src/utils/mailer');

describe('authController.register', () => {
  beforeEach(() => mockDb.reset());

  it('rejects registration when the email is already taken', async () => {
    mockDb.mockResolveOnce([{ user_id: 'existing-user' }]); // email lookup finds someone

    const req = mockReq({ body: { fullName: 'Jane Doe', email: 'jane@example.com', password: 'Password123' } });
    await expect(authController.register(req, mockRes())).rejects.toMatchObject({ statusCode: 409 });
  });

  it('registers a public user as auto-approved and sends a verification email', async () => {
    mockDb.mockResolveOnce([]); // no existing user
    mockDb.mockResolveOnce([{ role_id: 3 }]); // role lookup: public_user
    mockDb.mockResolveOnce([{ user_id: 'new-user-id', full_name: 'Jane Doe', email: 'jane@example.com', is_approved: true }]);

    const req = mockReq({ body: { fullName: 'Jane Doe', email: 'jane@example.com', password: 'Password123', role: 'public_user' } });
    const res = mockRes();
    await authController.register(req, res);

    expect(res.statusCode).toBe(201);
    expect(res.body.message).toMatch(/verify your email/i);
    expect(res.body.data.email).toBe('jane@example.com');
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it('registers a field officer as pending approval (not auto-approved)', async () => {
    mockDb.mockResolveOnce([]);
    mockDb.mockResolveOnce([{ role_id: 2 }]); // field_officer
    mockDb.mockResolveOnce([{ user_id: 'officer-id', full_name: 'Ahmed', email: 'ahmed@example.com', is_approved: false }]);

    const req = mockReq({ body: { fullName: 'Ahmed', email: 'ahmed@example.com', password: 'Password123', role: 'field_officer' } });
    const res = mockRes();
    await authController.register(req, res);

    expect(res.body.message).toMatch(/pending administrator approval/i);
  });

  it('rejects an unknown/invalid role at the role lookup step', async () => {
    mockDb.mockResolveOnce([]); // no existing user
    mockDb.mockResolveOnce([]); // role lookup returns nothing (shouldn't happen for allowed roles, but guard exists)

    const req = mockReq({ body: { fullName: 'X', email: 'x@example.com', password: 'Password123' } });
    await expect(authController.register(req, mockRes())).rejects.toMatchObject({ statusCode: 400 });
  });
});

describe('authController.login', () => {
  beforeEach(() => mockDb.reset());

  const activeApprovedUser = {
    user_id: 'user-1',
    full_name: 'System Admin',
    email: 'admin@gwrt.go.ke',
    is_active: true,
    is_approved: true,
    is_email_verified: true,
    role_name: 'admin',
  };

  it('rejects login for a non-existent email', async () => {
    mockDb.mockResolveOnce([]); // no user found

    const req = mockReq({ body: { email: 'ghost@gwrt.go.ke', password: 'whatever' } });
    await expect(authController.login(req, mockRes())).rejects.toMatchObject({ statusCode: 401 });
  });

  it('rejects login with the wrong password', async () => {
    const wrongHash = await bcrypt.hash('correct-password', 4);
    mockDb.mockResolveOnce([{ ...activeApprovedUser, password_hash: wrongHash }]);

    const req = mockReq({ body: { email: 'admin@gwrt.go.ke', password: 'incorrect-password' } });
    await expect(authController.login(req, mockRes())).rejects.toMatchObject({ statusCode: 401 });
  });

  it('rejects login for a deactivated account even with correct password', async () => {
    const hash = await bcrypt.hash('Password123!', 4);
    mockDb.mockResolveOnce([{ ...activeApprovedUser, is_active: false, password_hash: hash }]);

    const req = mockReq({ body: { email: 'admin@gwrt.go.ke', password: 'Password123!' } });
    await expect(authController.login(req, mockRes())).rejects.toMatchObject({ statusCode: 403 });
  });

  it('rejects login for an account pending approval', async () => {
    const hash = await bcrypt.hash('Password123!', 4);
    mockDb.mockResolveOnce([{ ...activeApprovedUser, is_approved: false, password_hash: hash }]);

    const req = mockReq({ body: { email: 'admin@gwrt.go.ke', password: 'Password123!' } });
    await expect(authController.login(req, mockRes())).rejects.toMatchObject({ statusCode: 403 });
  });

  it('returns access and refresh tokens for valid credentials', async () => {
    const hash = await bcrypt.hash('Password123!', 4);
    mockDb.mockResolveOnce([{ ...activeApprovedUser, password_hash: hash }]);
    mockDb.mockResolveOnce({ rowCount: 1 }); // last_login_at update

    const req = mockReq({ body: { email: 'admin@gwrt.go.ke', password: 'Password123!' } });
    const res = mockRes();
    await authController.login(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(res.body.data.refreshToken).toEqual(expect.any(String));
    expect(res.body.data.user.role).toBe('admin');
  });
});

describe('authController.forgotPassword', () => {
  beforeEach(() => mockDb.reset());

  it('responds with a generic success message even when the email is not registered (no enumeration)', async () => {
    mockDb.mockResolveOnce([]); // no user found

    const req = mockReq({ body: { email: 'nobody@example.com' } });
    const res = mockRes();
    await authController.forgotPassword(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/if that email is registered/i);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('sends a reset email and returns the same generic message when the user exists', async () => {
    mockDb.mockResolveOnce([{ user_id: 'user-1', full_name: 'Jane' }]);
    mockDb.mockResolveOnce({ rowCount: 1 }); // token update

    const req = mockReq({ body: { email: 'jane@example.com' } });
    const res = mockRes();
    await authController.forgotPassword(req, res);

    expect(res.body.message).toMatch(/if that email is registered/i);
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });
});

describe('authController.resetPassword', () => {
  beforeEach(() => mockDb.reset());

  it('rejects an invalid or expired reset token', async () => {
    mockDb.mockResolveOnce([]); // token lookup finds nothing

    const req = mockReq({ body: { token: 'bad-token', newPassword: 'NewPassword123' } });
    await expect(authController.resetPassword(req, mockRes())).rejects.toMatchObject({ statusCode: 400 });
  });

  it('resets the password for a valid token', async () => {
    mockDb.mockResolveOnce([{ user_id: 'user-1' }]);
    mockDb.mockResolveOnce({ rowCount: 1 }); // password update

    const req = mockReq({ body: { token: 'valid-token', newPassword: 'NewPassword123' } });
    const res = mockRes();
    await authController.resetPassword(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/reset successfully/i);
  });
});
