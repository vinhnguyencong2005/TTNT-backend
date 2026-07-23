const express = require('express');
const router = express.Router();
const controller = require('../controllers/studentQuestionResponseController');
const authMiddleware = require('../middleware/auth');

// GET /student-question-responses?entry_id=xxx — Lấy responses theo entry
router.get('/', authMiddleware, controller.getAll);

// GET /student-question-responses/:id — Lấy 1 response
router.get('/:id', authMiddleware, controller.getById);

// POST /student-question-responses/bulk — Tạo nhiều responses cùng lúc
// Phải đặt trước /:id để tránh conflict
router.post('/bulk', authMiddleware, controller.createBulk);

// POST /student-question-responses — Tạo 1 response
router.post('/', authMiddleware, controller.create);

// PUT /student-question-responses/:id — Cập nhật response
router.put('/:id', authMiddleware, controller.update);

// DELETE /student-question-responses/:id — Xóa response (role 2, 3)
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
