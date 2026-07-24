const express = require('express');
const router = express.Router();
const controller = require('../controllers/materialController');
const authMiddleware = require('../middleware/auth');

// POST /materials/presigned-url — Sinh S3 presigned URL để Frontend upload trực tiếp lên S3
router.post('/presigned-url', authMiddleware, controller.getPresignedUrl);

// POST /materials/upload-local — Tải file trực tiếp lưu vào local disk server (fallback khi không dùng S3)
router.post('/upload-local', authMiddleware, controller.uploadLocal);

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
