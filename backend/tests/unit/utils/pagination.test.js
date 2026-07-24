const { getPagination, buildMeta } = require('../../../src/utils/pagination');

describe('getPagination', () => {
  it('defaults to page 1 and limit 20 when query is empty', () => {
    expect(getPagination({})).toEqual({ page: 1, limit: 20, offset: 0 });
  });

  it('computes the correct offset for a given page and limit', () => {
    expect(getPagination({ page: '3', limit: '10' })).toEqual({ page: 3, limit: 10, offset: 20 });
  });

  it('clamps page below 1 up to 1', () => {
    expect(getPagination({ page: '-5', limit: '10' })).toEqual({ page: 1, limit: 10, offset: 0 });
  });

  it('clamps limit above 100 down to 100', () => {
    expect(getPagination({ page: '1', limit: '5000' })).toEqual({ page: 1, limit: 100, offset: 0 });
  });

  it('clamps limit below 1 up to 1', () => {
    expect(getPagination({ page: '1', limit: '0' })).toEqual({ page: 1, limit: 1, offset: 0 });
  });

  it('ignores non-numeric input and falls back to defaults', () => {
    expect(getPagination({ page: 'abc', limit: 'xyz' })).toEqual({ page: 1, limit: 20, offset: 0 });
  });
});

describe('buildMeta', () => {
  it('calculates totalPages by rounding up', () => {
    expect(buildMeta(1, 10, 25)).toEqual({ page: 1, limit: 10, totalItems: 25, totalPages: 3 });
  });

  it('returns at least 1 total page even when there are zero items', () => {
    expect(buildMeta(1, 10, 0)).toEqual({ page: 1, limit: 10, totalItems: 0, totalPages: 1 });
  });

  it('handles an exact multiple of the limit', () => {
    expect(buildMeta(2, 20, 40)).toEqual({ page: 2, limit: 20, totalItems: 40, totalPages: 2 });
  });
});
