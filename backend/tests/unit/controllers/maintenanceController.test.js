const { createMockDb } = require('../../helpers/mockDb');
const { mockReq, mockRes } = require('../../helpers/mockExpress');

const mockDb = createMockDb();
jest.mock('../../../src/config/db', () => mockDb);
jest.mock('../../../src/utils/audit', () => ({ logAudit: jest.fn().mockResolvedValue(undefined) }));

const maintenanceController = require('../../../src/controllers/maintenanceController');

describe('maintenanceController.createMaintenance', () => {
  beforeEach(() => mockDb.reset());

  it('creates a scheduled record without touching the water point status', async () => {
    mockDb.mockResolveOnce([{ maintenance_id: 'm-1' }]); // insert
    mockDb.mockResolveOnce([{ maintenance_id: 'm-1', status: 'Scheduled', water_point_name: 'Waberi Borehole 1' }]); // full re-select

    const req = mockReq({
      user: { userId: 'officer-1', roleName: 'field_officer' },
      body: { waterPointId: 'wp-1', description: 'Routine inspection.' },
    });
    const res = mockRes();
    await maintenanceController.createMaintenance(req, res);

    expect(res.statusCode).toBe(201);
    expect(res.body.data.status).toBe('Scheduled');
    expect(mockDb.calls).toHaveLength(2); // no water_points status update for a Scheduled record
  });

  it('flips the water point to Under Maintenance when status is In Progress', async () => {
    mockDb.mockResolveOnce([{ maintenance_id: 'm-2' }]); // insert
    mockDb.mockResolveOnce({ rowCount: 1 }); // water_points status update
    mockDb.mockResolveOnce([{ maintenance_id: 'm-2', status: 'In Progress' }]); // full re-select

    const req = mockReq({
      user: { userId: 'officer-1', roleName: 'field_officer' },
      body: { waterPointId: 'wp-1', description: 'Repairing pump.', status: 'In Progress' },
    });
    const res = mockRes();
    await maintenanceController.createMaintenance(req, res);

    expect(res.statusCode).toBe(201);
    expect(mockDb.calls[1].text).toMatch(/Under Maintenance/);
  });
});

describe('maintenanceController.listMaintenance', () => {
  beforeEach(() => mockDb.reset());

  it('scopes to performed_by for field officers even without an explicit mine filter', async () => {
    mockDb.mockResolveOnce([{ count: '2' }]);
    mockDb.mockResolveOnce([{ maintenance_id: 'm-1' }, { maintenance_id: 'm-2' }]);

    const req = mockReq({ user: { userId: 'officer-1', roleName: 'field_officer' }, query: {} });
    await maintenanceController.listMaintenance(req, mockRes());

    expect(mockDb.calls[0].text).toMatch(/performed_by/);
    expect(mockDb.calls[0].params).toContain('officer-1');
  });

  it('does not scope by performed_by for admins by default', async () => {
    mockDb.mockResolveOnce([{ count: '5' }]);
    mockDb.mockResolveOnce([]);

    const req = mockReq({ user: { userId: 'admin-1', roleName: 'admin' }, query: {} });
    await maintenanceController.listMaintenance(req, mockRes());

    expect(mockDb.calls[0].text).not.toMatch(/performed_by/);
  });

  it('filters by status when provided', async () => {
    mockDb.mockResolveOnce([{ count: '1' }]);
    mockDb.mockResolveOnce([{ maintenance_id: 'm-1', status: 'Completed' }]);

    const req = mockReq({ user: { userId: 'admin-1', roleName: 'admin' }, query: { status: 'Completed' } });
    await maintenanceController.listMaintenance(req, mockRes());

    expect(mockDb.calls[0].text).toMatch(/m\.status = \$1/);
    expect(mockDb.calls[0].params).toContain('Completed');
  });
});

describe('maintenanceController.updateMaintenance', () => {
  beforeEach(() => mockDb.reset());

  it('throws 404 when the maintenance record does not exist', async () => {
    mockDb.mockResolveOnce([]);
    const req = mockReq({ params: { id: 'missing' }, body: { status: 'Completed' } });
    await expect(maintenanceController.updateMaintenance(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });

  it('sets the water point back to Functional when status becomes Completed', async () => {
    mockDb.mockResolveOnce([{ maintenance_id: 'm-1', water_point_id: 'wp-1', status: 'Completed' }]); // update
    mockDb.mockResolveOnce({ rowCount: 1 }); // water_points -> Functional

    const req = mockReq({ params: { id: 'm-1' }, body: { status: 'Completed', completedDate: '2026-07-20' } });
    const res = mockRes();
    await maintenanceController.updateMaintenance(req, res);

    expect(res.body.data.status).toBe('Completed');
    expect(mockDb.calls[1].text).toMatch(/Functional/);
  });

  it('does not touch the water point when status is unrelated (e.g. cost-only update)', async () => {
    mockDb.mockResolveOnce([{ maintenance_id: 'm-1', water_point_id: 'wp-1', status: 'Scheduled' }]);

    const req = mockReq({ params: { id: 'm-1' }, body: { cost: 5000 } });
    const res = mockRes();
    await maintenanceController.updateMaintenance(req, res);

    expect(res.statusCode).toBe(200);
    expect(mockDb.calls).toHaveLength(1); // only the update — no water_points touch, audit is mocked
  });
});
