// Builds a fake Express `res` object that records what a controller sends.
// Usage: const res = mockRes(); await controller(req, res); expect(res.statusCode).toBe(201);
function mockRes() {
  const res = {};
  res.statusCode = null;
  res.body = null;
  res.headers = {};

  res.status = jest.fn((code) => {
    res.statusCode = code;
    return res;
  });

  res.json = jest.fn((payload) => {
    res.body = payload;
    // Controllers that don't call res.status() first default to 200
    if (res.statusCode === null) res.statusCode = 200;
    return res;
  });

  res.send = jest.fn((payload) => {
    res.body = payload;
    if (res.statusCode === null) res.statusCode = 200;
    return res;
  });

  res.header = jest.fn((key, value) => {
    res.headers[key] = value;
    return res;
  });

  res.attachment = jest.fn(() => res);
  res.end = jest.fn(() => res);
  res.pipe = jest.fn(() => res);

  return res;
}

// Builds a fake authenticated req. Merge in overrides for body/params/query/user.
function mockReq(overrides = {}) {
  return {
    body: {},
    params: {},
    query: {},
    headers: {},
    ip: '127.0.0.1',
    user: { userId: 'user-1', roleName: 'admin', email: 'admin@gwrt.go.ke', fullName: 'Test Admin' },
    ...overrides,
  };
}

module.exports = { mockRes, mockReq };
