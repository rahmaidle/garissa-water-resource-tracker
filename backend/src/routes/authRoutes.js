const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const auth = require('../controllers/authController');

const router = express.Router();

router.post(
  '/register',
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required.'),
    body('email').isEmail().withMessage('A valid email is required.').normalizeEmail(),
    body('phone').optional().isMobilePhone('any').withMessage('A valid phone number is required.'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters.')
      .matches(/\d/)
      .withMessage('Password must contain at least one number.'),
    body('role').optional().isIn(['field_officer', 'public_user']),
  ],
  validate,
  auth.register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('A valid email is required.').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validate,
  auth.login
);

router.post('/refresh', auth.refresh);

router.get('/verify-email', auth.verifyEmail);

router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('A valid email is required.').normalizeEmail()],
  validate,
  auth.forgotPassword
);

router.post(
  '/reset-password',
  [
    body('token').notEmpty().withMessage('Reset token is required.'),
    body('newPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  ],
  validate,
  auth.resetPassword
);

router.get('/me', authenticate, auth.getMe);

module.exports = router;
