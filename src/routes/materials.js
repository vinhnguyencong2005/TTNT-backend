const express = require('express');
const router = express.Router();
const controller = require('../controllers/materialController');
const authMiddleware = require('../middleware/auth');

// GET /materials?chapter_id=xxx — Lấy tất cả hoặc lọc theo chapter
router.get('/', authMiddleware, controller.getAll);

// GET /materials/:id — Lấy 1 material
router.get('/:id', authMiddleware, controller.getById);

// POST /materials — Tạo material mới (role 2, 3)
router.post('/', authMiddleware, controller.create);

// PUT /materials/:id — Cập nhật material (role 2, 3)
router.put('/:id', authMiddleware, controller.update);

// DELETE /materials/:id — Xóa material (role 2, 3)
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
