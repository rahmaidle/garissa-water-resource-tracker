const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const wp = require('../controllers/waterPointController');

const router = express.Router();

const createValidators = [
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('subCounty').trim().notEmpty().withMessage('Sub-county is required.'),
  body('ward').trim().notEmpty().withMessage('Ward is required.'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required.'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required.'),
  body('type').isIn(['Borehole', 'Well', 'Dam', 'River', 'Pipeline', 'Water Kiosk', 'Water Pan']),
  body('status').optional().isIn(['Functional', 'Dry', 'Damaged', 'Under Maintenance']),
];

// Public listing (no auth) so public users can browse water points
router.get('/', wp.listWaterPoints);
router.get('/nearby', wp.getNearbyWaterPoints);

router.use(authenticate);

router.get('/assigned', authorize('field_officer'), wp.getAssignedWaterPoints);
router.get('/:id', wp.getWaterPoint);
router.get('/:id/history', authorize('admin', 'field_officer'), wp.getWaterPointHistory);

router.post('/', authorize('admin'), createValidators, validate, wp.createWaterPoint);
router.put('/:id', authorize('admin'), wp.updateWaterPoint);
router.patch(
  '/:id/status',
  authorize('admin', 'field_officer'),
  [
    body('status').optional().isIn(['Functional', 'Dry', 'Damaged', 'Under Maintenance']),
    body('waterLevelPercent').optional().isInt({ min: 0, max: 100 }),
    body('notes').optional().isString().isLength({ max: 2000 }).withMessage('Notes must be 2000 characters or fewer.'),
  ],
  validate,
  wp.updateWaterPointStatus
);
router.post('/:id/images', authorize('admin', 'field_officer'), upload.array('images', 5), wp.addWaterPointImages);
router.delete('/:id', authorize('admin'), wp.deleteWaterPoint);

module.exports = router;