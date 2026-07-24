const bcrypt = require('bcrypt');
const { createMockDb } = require('../../helpers/mockDb');
const { mockReq, mockRes } = require('../../helpers/mockExpress');

const mockDb = createMockDb();
jest.mock('../../../src/config/db', () => mockDb);
jest.mock('../../../src/utils/audit', () => ({ logAudit: jest.fn().mockResolvedValue(undefined) }));

const userController = require('../../../src/controllers/userController');

describe('userController.listUsers', () => {
  beforeEach(() => mockDb.reset());

  it('returns paginated users with meta built from the count query', async () => {
    mockDb.mockResolveOnce([{ count: '3' }]);
    mockDb.mockResolveOnce([
      { user_id: 'u-1', full_name: 'Ahmed', role_name: 'field_officer' },
      { user_id: 'u-2', full_name: 'Fatuma', role_name: 'public_user' },
    ]);

    const req = mockReq({ query: { page: '1', limit: '10' } });
    const res = mockRes();
    await userController.listUsers(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta.totalItems).toBe(3);
  });

  it('filters to pending approval when status=pending', async () => {
    mockDb.mockResolveOnce([{ count: '1' }]);
    mockDb.mockResolveOnce([{ user_id: 'u-3', is_approved: false }]);

    const req = mockReq({ query: { status: 'pending' } });
    await userController.listUsers(req, mockRes());

    expect(mockDb.calls[0].text).toMatch(/is_approved = FALSE/);
  });
});

describe('userController.getUser', () => {
  beforeEach(() => mockDb.reset());

  it('throws 404 when the user does not exist', async () => {
    mockDb.mockResolveOnce([]);
    const req = mockReq({ params: { id: 'missing' } });
    await expect(userController.getUser(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });

  it('returns the user when found', async () => {
    mockDb.mockResolveOnce([{ user_id: 'u-1', full_name: 'Ahmed' }]);
    const req = mockReq({ params: { id: 'u-1' } });
    const res = mockRes();
    await userController.getUser(req, res);
    expect(res.body.data.full_name).toBe('Ahmed');
  });
});

describe('userController.approveUser', () => {
  beforeEach(() => mockDb.reset());

  it('throws 404 when the user does not exist', async () => {
    mockDb.mockResolveOnce([]);
    const req = mockReq({ params: { id: 'missing' } });
    await expect(userController.approveUser(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });

  it('approves the user and inserts a notification', async () => {
    mockDb.mockResolveOnce([{ user_id: 'u-1', full_name: 'Ahmed', email: 'ahmed@example.com' }]); // update
    mockDb.mockResolveOnce({ rowCount: 1 }); // notification insert

    const req = mockReq({ params: { id: 'u-1' } });
    const res = mockRes();
    await userController.approveUser(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/approved/i);
    expect(mockDb.calls[1].text).toMatch(/notifications/);
  });
});

describe('userController.setUserStatus', () => {
  beforeEach(() => mockDb.reset());

  it('throws 404 when the user does not exist', async () => {
    mockDb.mockResolveOnce([]);
    const req = mockReq({ params: { id: 'missing' }, body: { isActive: false } });
    await expect(userController.setUserStatus(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });

  it('deactivates a user and returns a matching message', async () => {
    mockDb.mockResolveOnce([{ user_id: 'u-1', full_name: 'Ahmed', is_active: false }]);
    const req = mockReq({ params: { id: 'u-1' }, body: { isActive: false } });
    const res = mockRes();
    await userController.setUserStatus(req, res);
    expect(res.body.message).toMatch(/deactivated/i);
  });

  it('activates a user and returns a matching message', async () => {
    mockDb.mockResolveOnce([{ user_id: 'u-1', full_name: 'Ahmed', is_active: true }]);
    const req = mockReq({ params: { id: 'u-1' }, body: { isActive: true } });
    const res = mockRes();
    await userController.setUserStatus(req, res);
    expect(res.body.message).toMatch(/activated/i);
  });
});

describe('userController.changeUserRole', () => {
  beforeEach(() => mockDb.reset());

  it('rejects an invalid role before touching the users table', async () => {
    mockDb.mockResolveOnce([]); // role lookup finds nothing
    const req = mockReq({ params: { id: 'u-1' }, body: { role: 'superuser' } });
    await expect(userController.changeUserRole(req, mockRes())).rejects.toMatchObject({ statusCode: 400 });
  });

  it('updates the role for a valid role name', async () => {
    mockDb.mockResolveOnce([{ role_id: 2 }]); // role lookup: field_officer
    mockDb.mockResolveOnce([{ user_id: 'u-1', full_name: 'Ahmed', email: 'ahmed@example.com' }]);

    const req = mockReq({ params: { id: 'u-1' }, body: { role: 'field_officer' } });
    const res = mockRes();
    await userController.changeUserRole(req, res);

    expect(res.statusCode).toBe(200);
    expect(mockDb.calls[1].params).toContain(2);
  });
});

describe('userController.deleteUser', () => {
  beforeEach(() => mockDb.reset());

  it('throws 404 when nothing was deleted', async () => {
    mockDb.mockResolveOnce([]);
    const req = mockReq({ params: { id: 'missing' } });
    await expect(userController.deleteUser(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });

  it('returns 200 on successful delete', async () => {
    mockDb.mockResolveOnce([{ user_id: 'u-1' }]);
    const req = mockReq({ params: { id: 'u-1' } });
    const res = mockRes();
    await userController.deleteUser(req, res);
    expect(res.statusCode).toBe(200);
  });
});

describe('userController.changePassword', () => {
  beforeEach(() => mockDb.reset());

  it('rejects when the current password is incorrect', async () => {
    const wrongHash = await bcrypt.hash('actual-password', 4);
    mockDb.mockResolveOnce([{ password_hash: wrongHash }]);

    const req = mockReq({ body: { currentPassword: 'guessed-wrong', newPassword: 'NewPassword123' } });
    await expect(userController.changePassword(req, mockRes())).rejects.toMatchObject({ statusCode: 401 });
  });

  it('updates the password when the current password matches', async () => {
    const correctHash = await bcrypt.hash('current-password', 4);
    mockDb.mockResolveOnce([{ password_hash: correctHash }]);
    mockDb.mockResolveOnce({ rowCount: 1 }); // update

    const req = mockReq({ body: { currentPassword: 'current-password', newPassword: 'NewPassword123' } });
    const res = mockRes();
    await userController.changePassword(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/changed successfully/i);
  });
});

describe('userController.updateProfile', () => {
  beforeEach(() => mockDb.reset());

  it('updates only the provided fields', async () => {
    mockDb.mockResolveOnce([{ user_id: 'u-1', full_name: 'New Name', phone: '+254700000009' }]);
    const req = mockReq({ body: { fullName: 'New Name' } });
    const res = mockRes();
    await userController.updateProfile(req, res);
    expect(res.body.data.full_name).toBe('New Name');
  });
});
