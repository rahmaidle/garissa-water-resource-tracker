const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const dashboard = require('../controllers/dashboardController');

const router = express.Router();
router.use(authenticate, authorize('admin'));

router.get('/stats', dashboard.getStats);
router.get('/recent-activity', dashboard.getRecentActivity);
router.get('/charts/water-points-by-status', dashboard.chartWaterPointsByStatus);
router.get('/charts/water-points-by-type', dashboard.chartWaterPointsByType);
router.get('/charts/complaint-trends', dashboard.chartComplaintTrends);
router.get('/charts/complaints-by-type', dashboard.chartComplaintsByType);
router.get('/charts/maintenance-trends', dashboard.chartMaintenanceTrends);
router.get('/charts/user-registrations', dashboard.chartUserRegistrations);
router.get('/charts/water-points-distribution', dashboard.chartWaterPointsDistribution);

module.exports = router;
