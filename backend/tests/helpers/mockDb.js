// A queue-based mock for src/config/db.js.
// Push expected { rows } results in the order your controller code will query for them,
// then assert on the SQL/params captured in mockDb.calls.
function createMockDb() {
  const queue = [];
  const calls = [];

  const query = jest.fn(async (text, params) => {
    calls.push({ text, params });
    if (queue.length === 0) {
      throw new Error(
        `mockDb.query called but no result was queued.\nQuery was: ${text}\nParams: ${JSON.stringify(params)}`
      );
    }
    const next = queue.shift();
    if (next instanceof Error) throw next;
    return next;
  });

  return {
    query,
    calls,
    // Queue a { rows } object (or throw an Error) to be returned by the next query() call.
    mockResolveOnce(rows) {
      queue.push({ rows });
    },
    mockRejectOnce(error) {
      queue.push(error);
    },
    reset() {
      queue.length = 0;
      calls.length = 0;
      query.mockClear();
    },
  };
}

module.exports = { createMockDb };
