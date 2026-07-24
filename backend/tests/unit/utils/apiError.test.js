const ApiError = require('../../../src/utils/ApiError');

describe('ApiError', () => {
  it('sets statusCode and message', () => {
    const err = new ApiError(404, 'Not found.');
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe('Not found.');
  });

  it('defaults details to null when not provided', () => {
    const err = new ApiError(400, 'Bad request.');
    expect(err.details).toBeNull();
  });

  it('accepts optional details', () => {
    const details = [{ field: 'email', message: 'Invalid email.' }];
    const err = new ApiError(400, 'Validation failed.', details);
    expect(err.details).toEqual(details);
  });

  it('is a real Error instance with a stack trace', () => {
    const err = new ApiError(500, 'Server error.');
    expect(err).toBeInstanceOf(Error);
    expect(err.stack).toBeDefined();
  });
});
