const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const maintenance = require('../controllers/maintenanceController');
 
const router = express.Router();
router.use(authenticate);
 
router.get('/', authorize('admin', 'field_officer'), maintenance.listMaintenance);
router.post(
  '/',
  authorize('admin', 'field_officer'),
  [
    body('waterPointId').isUUID().withMessage('A valid water point ID is required.'),
    body('description').trim().notEmpty().withMessage('Description is required.'),
  ],
  validate,
  maintenance.createMaintenance
);
router.patch(
  '/:id',
  authorize('admin', 'field_officer'),
  [body('performedBy').optional({ nullable: true }).isUUID().withMessage('A valid officer ID is required.')],
  validate,
  maintenance.updateMaintenance
);
 
module.exports = router;
 