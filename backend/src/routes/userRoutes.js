const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const users = require('../controllers/userController');

const router = express.Router();

router.use(authenticate);

// Self-service profile routes (any authenticated user)
router.put('/me', [body('fullName').optional().trim().notEmpty(), body('phone').optional().isMobilePhone('any')], validate, users.updateProfile);
router.put(
  '/me/password',
  [
    body('currentPassword').notEmpty(),
    body('newPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  ],
  validate,
  users.changePassword
);

// Admin-only user management
router.get('/', authorize('admin'), users.listUsers);
router.get('/:id', authorize('admin'), users.getUser);
router.patch('/:id/approve', authorize('admin'), users.approveUser);
router.patch('/:id/reject', authorize('admin'), users.rejectUser);
router.patch('/:id/status', authorize('admin'), [body('isActive').isBoolean()], validate, users.setUserStatus);
router.put('/:id/role', authorize('admin'), [body('role').isIn(['admin', 'field_officer', 'public_user'])], validate, users.changeUserRole);
router.delete('/:id', authorize('admin'), users.deleteUser);

module.exports = router;