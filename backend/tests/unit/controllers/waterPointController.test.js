const { createMockDb } = require('../../helpers/mockDb');
const { mockReq, mockRes } = require('../../helpers/mockExpress');

const mockDb = createMockDb();
jest.mock('../../../src/config/db', () => mockDb);

// See complaintController.test.js for why this is required: logAudit() issues its own
// db.query() call mid-sequence in createWaterPoint/updateWaterPoint, which would otherwise
// consume a queued result meant for the real follow-up query.
jest.mock('../../../src/utils/audit', () => ({ logAudit: jest.fn().mockResolvedValue(undefined) }));

const waterPointController = require('../../../src/controllers/waterPointController');
const ApiError = require('../../../src/utils/ApiError');

describe('waterPointController.listWaterPoints', () => {
  beforeEach(() => mockDb.reset());

  it('returns rows with pagination meta built from the count query', async () => {
    mockDb.mockResolveOnce([{ count: '2' }]); // count query
    mockDb.mockResolveOnce([
      { water_point_id: 'wp-1', name: 'Waberi Borehole 1', status: 'Functional' },
      { water_point_id: 'wp-2', name: 'Galbet Kiosk', status: 'Dry' },
    ]);

    const req = mockReq({ query: { page: '1', limit: '10' } });
    const res = mockRes();
    await waterPointController.listWaterPoints(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta).toEqual({ page: 1, limit: 10, totalItems: 2, totalPages: 1 });
  });

  it('includes a search filter in the SQL and params when provided', async () => {
    mockDb.mockResolveOnce([{ count: '0' }]);
    mockDb.mockResolveOnce([]);

    const req = mockReq({ query: { search: 'Waberi' } });
    await waterPointController.listWaterPoints(req, mockRes());

    const countCall = mockDb.calls[0];
    expect(countCall.text).toMatch(/ILIKE/);
    expect(countCall.params[0]).toBe('%Waberi%');
  });
});

describe('waterPointController.getWaterPoint', () => {
  beforeEach(() => mockDb.reset());

  it('throws a 404 when the water point does not exist', async () => {
    mockDb.mockResolveOnce([]);
    const req = mockReq({ params: { id: 'missing-id' } });
    await expect(waterPointController.getWaterPoint(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });

  it('returns the water point when found', async () => {
    mockDb.mockResolveOnce([{ water_point_id: 'wp-1', name: 'Waberi Borehole 1' }]);
    const req = mockReq({ params: { id: 'wp-1' } });
    const res = mockRes();
    await waterPointController.getWaterPoint(req, res);
    expect(res.body.data.name).toBe('Waberi Borehole 1');
  });
});

describe('waterPointController.createWaterPoint', () => {
  beforeEach(() => mockDb.reset());

  it('creates or reuses a location, inserts the water point, and returns the full record', async () => {
    mockDb.mockResolveOnce([{ location_id: 42 }]); // location upsert
    mockDb.mockResolveOnce([{ water_point_id: 'new-wp-id' }]); // insert
    mockDb.mockResolveOnce([{ water_point_id: 'new-wp-id', name: 'New Borehole' }]); // full re-select

    const req = mockReq({
      body: {
        name: 'New Borehole', subCounty: 'Garissa Township', ward: 'Waberi', latitude: -0.45, longitude: 39.64,
        type: 'Borehole', status: 'Functional',
      },
    });
    const res = mockRes();
    await waterPointController.createWaterPoint(req, res);

    expect(res.statusCode).toBe(201);
    expect(res.body.data.water_point_id).toBe('new-wp-id');
    // the insert used the location_id resolved from the first query
    expect(mockDb.calls[1].params).toContain(42);
  });
});

describe('waterPointController.updateWaterPointStatus', () => {
  beforeEach(() => mockDb.reset());

  it('throws 404 for a non-existent water point', async () => {
    mockDb.mockResolveOnce([]); // existence check finds nothing
    const req = mockReq({ params: { id: 'missing' }, body: { status: 'Dry' } });
    await expect(waterPointController.updateWaterPointStatus(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });

  it('updates status and returns the updated row', async () => {
    mockDb.mockResolveOnce([{ status: 'Functional', water_level_percent: 80 }]); // existence check
    mockDb.mockResolveOnce([{ water_point_id: 'wp-1', name: 'Waberi Borehole 1', status: 'Dry' }]); // update
    const req = mockReq({ params: { id: 'wp-1' }, body: { status: 'Dry' }, user: { userId: 'officer-1', roleName: 'field_officer' } });
    const res = mockRes();
    await waterPointController.updateWaterPointStatus(req, res);
    expect(res.body.data.status).toBe('Dry');
  });

  it('records a from/to audit detail only for fields that actually changed', async () => {
    mockDb.mockResolveOnce([{ status: 'Functional', water_level_percent: 80 }]); // existence check
    mockDb.mockResolveOnce([{ water_point_id: 'wp-1', name: 'Waberi Borehole 1', status: 'Dry' }]); // update
    const req = mockReq({
      params: { id: 'wp-1' },
      body: { status: 'Dry', waterLevelPercent: 80 }, // level unchanged, status changed
      user: { userId: 'officer-1', roleName: 'field_officer' },
    });
    await waterPointController.updateWaterPointStatus(req, mockRes());

    const { logAudit } = require('../../../src/utils/audit');
    const call = logAudit.mock.calls[logAudit.mock.calls.length - 1][0];
    expect(call.details).toEqual({ status: { from: 'Functional', to: 'Dry' } });
  });
});

describe('waterPointController.getWaterPointHistory', () => {
  beforeEach(() => mockDb.reset());

  it('throws 404 when the water point does not exist', async () => {
    mockDb.mockResolveOnce([]);
    const req = mockReq({ params: { id: 'missing' } });
    await expect(waterPointController.getWaterPointHistory(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });

  it('splits audit log entries into status and water level history', async () => {
    mockDb.mockResolveOnce([{ water_point_id: 'wp-1' }]); // existence check
    mockDb.mockResolveOnce([
      {
        audit_id: 'a-1',
        action: 'UPDATE_WATER_POINT_STATUS',
        details: { status: { from: 'Functional', to: 'Dry' } },
        created_at: '2026-01-05T00:00:00Z',
        changed_by: 'Ahmed Field Officer',
      },
      {
        audit_id: 'a-2',
        action: 'UPDATE_WATER_POINT_STATUS',
        details: { waterLevelPercent: { from: 90, to: 40 } },
        created_at: '2026-01-04T00:00:00Z',
        changed_by: 'Ahmed Field Officer',
      },
      {
        audit_id: 'a-3',
        action: 'UPDATE_WATER_POINT',
        details: null,
        created_at: '2026-01-03T00:00:00Z',
        changed_by: 'System Administrator',
      },
    ]); // audit log query
    mockDb.mockResolveOnce([]); // maintenance history query

    const req = mockReq({ params: { id: 'wp-1' } });
    const res = mockRes();
    await waterPointController.getWaterPointHistory(req, res);

    expect(res.body.data.statusHistory).toEqual([
      { from: 'Functional', to: 'Dry', changedBy: 'Ahmed Field Officer', changedAt: '2026-01-05T00:00:00Z' },
    ]);
    expect(res.body.data.waterLevelHistory).toEqual([
      { from: 90, to: 40, changedBy: 'Ahmed Field Officer', changedAt: '2026-01-04T00:00:00Z' },
    ]);
    expect(res.body.data.maintenanceHistory).toEqual([]);
  });

  it('returns maintenance history alongside the audit timeline', async () => {
    mockDb.mockResolveOnce([{ water_point_id: 'wp-1' }]); // existence check
    mockDb.mockResolveOnce([]); // audit log query
    mockDb.mockResolveOnce([
      { maintenance_id: 'm-1', status: 'Completed', description: 'Pump repair', cost: '1500.00', performed_by_name: 'Ahmed Field Officer' },
    ]);

    const req = mockReq({ params: { id: 'wp-1' } });
    const res = mockRes();
    await waterPointController.getWaterPointHistory(req, res);

    expect(res.body.data.maintenanceHistory).toHaveLength(1);
    expect(res.body.data.maintenanceHistory[0].description).toBe('Pump repair');
  });
});

describe('waterPointController.getNearbyWaterPoints', () => {
  beforeEach(() => mockDb.reset());

  it('requires lat and lng query params', async () => {
    const req = mockReq({ query: {} });
    await expect(waterPointController.getNearbyWaterPoints(req, mockRes())).rejects.toMatchObject({ statusCode: 400 });
  });

  it('returns nearby points sorted by distance', async () => {
    mockDb.mockResolveOnce([
      { water_point_id: 'wp-1', name: 'Close Point', distance_km: 1.2 },
      { water_point_id: 'wp-2', name: 'Far Point', distance_km: 8.9 },
    ]);
    const req = mockReq({ query: { lat: '-0.45', lng: '39.64', radiusKm: '10' } });
    const res = mockRes();
    await waterPointController.getNearbyWaterPoints(req, res);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0].distance_km).toBeLessThan(res.body.data[1].distance_km);
  });
});

describe('waterPointController.deleteWaterPoint', () => {
  beforeEach(() => mockDb.reset());

  it('throws 404 when nothing was deleted', async () => {
    mockDb.mockResolveOnce([]);
    const req = mockReq({ params: { id: 'missing' } });
    await expect(waterPointController.deleteWaterPoint(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });

  it('returns 200 on successful delete', async () => {
    mockDb.mockResolveOnce([{ water_point_id: 'wp-1' }]);
    const req = mockReq({ params: { id: 'wp-1' } });
    const res = mockRes();
    await waterPointController.deleteWaterPoint(req, res);
    expect(res.statusCode).toBe(200);
  });
});
