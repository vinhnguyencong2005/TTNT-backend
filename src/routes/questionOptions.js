const express = require('express');
const router = express.Router();
const controller = require('../controllers/questionOptionController');
const authMiddleware = require('../middleware/auth');

// GET /question-options?question_id=xxx — Lấy tất cả hoặc lọc theo question
router.get('/', authMiddleware, controller.getAll);

// GET /question-options/:id — Lấy 1 option
router.get('/:id', authMiddleware, controller.getById);

// POST /question-options — Tạo option mới (role 2, 3)
router.post('/', authMiddleware, controller.create);

// PUT /question-options/:id — Cập nhật option (role 2, 3)
router.put('/:id', authMiddleware, controller.update);

// DELETE /question-options/:id — Xóa option (role 2, 3)
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
