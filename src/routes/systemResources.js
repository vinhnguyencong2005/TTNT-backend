const express = require('express');
const router = express.Router();
const controller = require('../controllers/systemResourceController');
const authMiddleware = require('../middleware/auth');

// GET /system-resources — Lấy danh sách biểu mẫu & tài liệu đào tạo
router.get('/', authMiddleware, controller.getAll);

// POST /system-resources — Dành cho Admin phát hành biểu mẫu mới
router.post('/', authMiddleware, controller.create);

// DELETE /system-resources/:id — Dành cho Admin xóa biểu mẫu
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
