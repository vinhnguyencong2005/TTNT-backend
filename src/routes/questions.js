const express = require('express');
const router = express.Router();
const controller = require('../controllers/questionController');
const authMiddleware = require('../middleware/auth');

// GET /questions?quiz_id=xxx — Lấy tất cả hoặc lọc theo quiz
router.get('/', authMiddleware, controller.getAll);

// GET /questions/:id/options — Lấy question kèm options
router.get('/:id/options', authMiddleware, controller.getWithOptions);

// GET /questions/:id — Lấy 1 question
router.get('/:id', authMiddleware, controller.getById);

// POST /questions — Tạo question mới (role 2, 3)
router.post('/', authMiddleware, controller.create);

// PUT /questions/:id — Cập nhật question (role 2, 3)
router.put('/:id', authMiddleware, controller.update);

// DELETE /questions/:id — Xóa question (role 2, 3)
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
