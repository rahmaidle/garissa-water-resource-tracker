const { createMockDb } = require('../../helpers/mockDb');
const { mockReq, mockRes } = require('../../helpers/mockExpress');

const mockDb = createMockDb();
jest.mock('../../../src/config/db', () => mockDb);

// logAudit() makes its own db.query() call internally. Several controller functions call
// it mid-sequence (between two "real" queries), which would otherwise silently consume a
// queued mockDb result meant for the next real call. Stubbing it out keeps the queue aligned
// with only the queries the test actually cares about.
jest.mock('../../../src/utils/audit', () => ({ logAudit: jest.fn().mockResolvedValue(undefined) }));

const complaintController = require('../../../src/controllers/complaintController');

describe('complaintController.createComplaint', () => {
  beforeEach(() => mockDb.reset());

  it('creates a complaint, notifies admins, and returns the full record', async () => {
    mockDb.mockResolveOnce([{ complaint_id: 'c-1', reference_number: 'GWRT-2026-000001' }]); // insert
    mockDb.mockResolveOnce([{ user_id: 'admin-1' }, { user_id: 'admin-2' }]); // admin lookup for notifications
    mockDb.mockResolveOnce({ rowCount: 1 }); // notification insert for admin-1
    mockDb.mockResolveOnce({ rowCount: 1 }); // notification insert for admin-2
    mockDb.mockResolveOnce([{ complaint_id: 'c-1', reference_number: 'GWRT-2026-000001', type: 'No Water' }]); // full re-select

    const req = mockReq({
      user: { userId: 'reporter-1', roleName: 'public_user' },
      body: { type: 'No Water', description: 'The tap has been dry for three days.' },
    });
    const res = mockRes();
    await complaintController.createComplaint(req, res);

    expect(res.statusCode).toBe(201);
    expect(res.body.data.reference_number).toBe('GWRT-2026-000001');
  });

  it('creates a location record when sub-county and ward are provided', async () => {
    mockDb.mockResolveOnce([{ location_id: 7 }]); // location upsert
    mockDb.mockResolveOnce([{ complaint_id: 'c-2', reference_number: 'GWRT-2026-000002' }]); // insert
    mockDb.mockResolveOnce([]); // no admins found
    mockDb.mockResolveOnce([{ complaint_id: 'c-2' }]); // full re-select

    const req = mockReq({
      user: { userId: 'reporter-1', roleName: 'public_user' },
      body: { type: 'Leakage', description: 'Pipe leaking near the market.', subCounty: 'Garissa Township', ward: 'Waberi' },
    });
    const res = mockRes();
    await complaintController.createComplaint(req, res);

    // the location_id from the first query should flow into the complaint insert params
    expect(mockDb.calls[1].params).toContain(7);
  });
});

describe('complaintController.listComplaints', () => {
  beforeEach(() => mockDb.reset());

  it('scopes the query to the reporter when the requester is a public user', async () => {
    mockDb.mockResolveOnce([{ count: '1' }]);
    mockDb.mockResolveOnce([{ complaint_id: 'c-1' }]);

    const req = mockReq({ user: { userId: 'reporter-1', roleName: 'public_user' }, query: {} });
    await complaintController.listComplaints(req, mockRes());

    expect(mockDb.calls[0].text).toMatch(/reporter_id/);
    expect(mockDb.calls[0].params).toContain('reporter-1');
  });

  it('scopes the query to the assigned officer when the requester is a field officer', async () => {
    mockDb.mockResolveOnce([{ count: '0' }]);
    mockDb.mockResolveOnce([]);

    const req = mockReq({ user: { userId: 'officer-1', roleName: 'field_officer' }, query: {} });
    await complaintController.listComplaints(req, mockRes());

    expect(mockDb.calls[0].text).toMatch(/assigned_officer_id/);
    expect(mockDb.calls[0].params).toContain('officer-1');
  });

  it('applies an unscoped query for admins unless a specific officerId filter is given', async () => {
    mockDb.mockResolveOnce([{ count: '5' }]);
    mockDb.mockResolveOnce([]);

    const req = mockReq({ user: { userId: 'admin-1', roleName: 'admin' }, query: {} });
    await complaintController.listComplaints(req, mockRes());

    expect(mockDb.calls[0].text).not.toMatch(/reporter_id|assigned_officer_id/);
  });
});

describe('complaintController.getComplaint', () => {
  beforeEach(() => mockDb.reset());

  it('throws 404 when the complaint does not exist', async () => {
    mockDb.mockResolveOnce([]);
    const req = mockReq({ params: { id: 'missing' } });
    await expect(complaintController.getComplaint(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });

  it("throws 403 when a public user tries to view someone else's complaint", async () => {
    mockDb.mockResolveOnce([{ complaint_id: 'c-1', reporter_id: 'someone-else' }]);
    const req = mockReq({ user: { userId: 'reporter-1', roleName: 'public_user' }, params: { id: 'c-1' } });
    await expect(complaintController.getComplaint(req, mockRes())).rejects.toMatchObject({ statusCode: 403 });
  });

  it('allows a public user to view their own complaint', async () => {
    mockDb.mockResolveOnce([{ complaint_id: 'c-1', reporter_id: 'reporter-1' }]);
    const req = mockReq({ user: { userId: 'reporter-1', roleName: 'public_user' }, params: { id: 'c-1' } });
    const res = mockRes();
    await complaintController.getComplaint(req, res);
    expect(res.statusCode).toBe(200);
  });
});

describe('complaintController.assignComplaint', () => {
  beforeEach(() => mockDb.reset());

  it('throws 404 when the complaint does not exist', async () => {
    mockDb.mockResolveOnce([]);
    const req = mockReq({ params: { id: 'missing' }, body: { officerId: 'officer-1' } });
    await expect(complaintController.assignComplaint(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });

  it('assigns the officer, sets status to In Progress, and notifies them', async () => {
    mockDb.mockResolveOnce([{ complaint_id: 'c-1', reference_number: 'GWRT-2026-000001' }]); // update
    mockDb.mockResolveOnce({ rowCount: 1 }); // notification insert

    const req = mockReq({ params: { id: 'c-1' }, body: { officerId: 'officer-1' } });
    const res = mockRes();
    await complaintController.assignComplaint(req, res);

    expect(res.statusCode).toBe(200);
    expect(mockDb.calls[0].text).toMatch(/In Progress/);
  });
});

describe('complaintController.updateComplaintStatus', () => {
  beforeEach(() => mockDb.reset());

  it('sets resolved_at only when the new status is Resolved', async () => {
    mockDb.mockResolveOnce([{ complaint_id: 'c-1', reference_number: 'GWRT-2026-000001', reporter_id: 'reporter-1', status: 'Resolved' }]);
    mockDb.mockResolveOnce({ rowCount: 1 }); // notification

    const req = mockReq({ params: { id: 'c-1' }, body: { status: 'Resolved', resolutionNotes: 'Pump repaired.' } });
    const res = mockRes();
    await complaintController.updateComplaintStatus(req, res);

    expect(res.body.data.status).toBe('Resolved');
    const updateParams = mockDb.calls[0].params;
    expect(updateParams).toContain('Resolved');
  });

  it('throws 404 when the complaint does not exist', async () => {
    mockDb.mockResolveOnce([]);
    const req = mockReq({ params: { id: 'missing' }, body: { status: 'Rejected' } });
    await expect(complaintController.updateComplaintStatus(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('complaintController.trackComplaint', () => {
  beforeEach(() => mockDb.reset());

  it('throws 404 for an unknown reference number', async () => {
    mockDb.mockResolveOnce([]);
    const req = mockReq({ params: { referenceNumber: 'GWRT-2026-999999' } });
    await expect(complaintController.trackComplaint(req, mockRes())).rejects.toMatchObject({ statusCode: 404 });
  });

  it('returns the complaint for a valid reference number', async () => {
    mockDb.mockResolveOnce([{ complaint_id: 'c-1', reference_number: 'GWRT-2026-000001', status: 'Pending' }]);
    const req = mockReq({ params: { referenceNumber: 'GWRT-2026-000001' } });
    const res = mockRes();
    await complaintController.trackComplaint(req, res);
    expect(res.body.data.status).toBe('Pending');
  });
});
