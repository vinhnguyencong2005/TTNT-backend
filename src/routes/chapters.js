const express = require('express');
const router = express.Router();
const controller = require('../controllers/chapterController');
const authMiddleware = require('../middleware/auth');

// GET /chapters — Lấy tất cả chapters
router.get('/', authMiddleware, controller.getAll);

// GET /chapters/:id — Lấy 1 chapter theo ID
router.get('/:id', authMiddleware, controller.getById);

// POST /chapters — Tạo chapter mới
router.post('/', authMiddleware, controller.create);

// PUT /chapters/:id — Cập nhật chapter
router.put('/:id', authMiddleware, controller.update);

// DELETE /chapters/:id — Xoá chapter
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
