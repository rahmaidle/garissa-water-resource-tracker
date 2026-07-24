const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const announcements = require('../controllers/announcementController');

const router = express.Router();

router.get('/', announcements.listAnnouncements); // public - no auth required to view
router.use(authenticate);
router.post('/', authorize('admin'), [body('title').notEmpty(), body('content').notEmpty()], validate, announcements.createAnnouncement);
router.put('/:id', authorize('admin'), announcements.updateAnnouncement);
router.delete('/:id', authorize('admin'), announcements.deleteAnnouncement);

module.exports = router;
