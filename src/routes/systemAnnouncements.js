const express = require('express');
const router = express.Router();
const controller = require('../controllers/systemAnnouncementController');
const authMiddleware = require('../middleware/auth');

// GET /system-announcements — Tất cả users đăng nhập đều xem được
router.get('/', authMiddleware, controller.getAll);

// GET /system-announcements/:id — Xem chi tiết 1 thông báo
router.get('/:id', authMiddleware, controller.getOne);

// POST /system-announcements — Chỉ Admin (role 3)
router.post('/', authMiddleware, controller.create);

// DELETE /system-announcements/:id — Chỉ Admin (role 3)
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
