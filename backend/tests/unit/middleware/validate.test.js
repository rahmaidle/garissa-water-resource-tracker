const { body, validationResult } = require('express-validator');
const validate = require('../../../src/middleware/validate');

// Helper: runs a real express-validator chain against a fake req, then hands off to validate().
async function runValidation(chain, req) {
  await chain.run(req);
  const next = jest.fn();
  validate(req, {}, next);
  return next;
}

describe('validate middleware', () => {
  it('calls next() with no arguments when validation passes', async () => {
    const req = { body: { email: 'user@example.com' } };
    const next = await runValidation(body('email').isEmail(), req);
    expect(next).toHaveBeenCalledWith();
  });

  it('calls next(error) with a 400 ApiError when validation fails', async () => {
    const req = { body: { email: 'not-an-email' } };
    const next = await runValidation(body('email').isEmail(), req);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe('Validation failed.');
  });

  it('attaches field-level details for each failed validator', async () => {
    const req = { body: { email: 'bad', password: '123' } };
    await body('email').isEmail().run(req);
    await body('password').isLength({ min: 8 }).run(req);

    const next = jest.fn();
    validate(req, {}, next);

    const err = next.mock.calls[0][0];
    const fields = err.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'password']));
  });
});
