const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const complaints = require('../controllers/complaintController');

const router = express.Router();

router.use(authenticate);

router.get('/track/:referenceNumber', complaints.trackComplaint);

router.post(
  '/',
  authorize('public_user', 'admin'),
  [
    body('type').isIn(['Broken Pump', 'No Water', 'Dirty Water', 'Leakage', 'Low Pressure', 'Illegal Connection', 'Other']),
    body('description').trim().notEmpty().withMessage('Description is required.'),
  ],
  validate,
  complaints.createComplaint
);

router.get('/', complaints.listComplaints);
router.get('/:id', complaints.getComplaint);

router.patch(
  '/:id/assign',
  authorize('admin'),
  [body('officerId').isUUID().withMessage('A valid officer ID is required.')],
  validate,
  complaints.assignComplaint
);

router.patch(
  '/:id/status',
  authorize('admin', 'field_officer'),
  [body('status').isIn(['Pending', 'In Progress', 'Resolved', 'Rejected'])],
  validate,
  complaints.updateComplaintStatus
);

router.post('/:id/images', upload.array('images', 5), complaints.addComplaintImages);

module.exports = router;
