const express = require('express');
const { authenticate } = require('../middleware/auth');
const notifications = require('../controllers/notificationController');

const router = express.Router();
router.use(authenticate);

router.get('/', notifications.listNotifications);
router.patch('/read-all', notifications.markAllAsRead);
router.patch('/:id/read', notifications.markAsRead);

module.exports = router;
