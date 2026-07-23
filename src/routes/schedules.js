const express = require('express');
const router = express.Router();
const controller = require('../controllers/scheduleController');
const authMiddleware = require('../middleware/auth');

// GET /schedules/my — Sinh viên xem lịch học của mình (?week=xx để lọc theo tuần)
// Phải đặt trước /:id để tránh conflict
router.get('/my', authMiddleware, controller.getMySchedule);

// GET /schedules?student_id=xxx&week=xx — Lấy tất cả (role 2, 3)
router.get('/', authMiddleware, controller.getAll);

// GET /schedules/:id — Lấy 1 schedule
router.get('/:id', authMiddleware, controller.getById);

// POST /schedules — Tạo schedule mới (role 2, 3)
router.post('/', authMiddleware, controller.create);

// PUT /schedules/:id — Cập nhật schedule (role 2, 3)
router.put('/:id', authMiddleware, controller.update);

// DELETE /schedules/:id — Xóa schedule (role 2, 3)
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
