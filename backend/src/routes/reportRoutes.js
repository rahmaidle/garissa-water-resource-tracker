const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const reports = require('../controllers/reportController');

const router = express.Router();
router.use(authenticate, authorize('admin'));

router.get('/export', reports.exportReport);
router.post('/log', reports.logReport);

module.exports = router;
