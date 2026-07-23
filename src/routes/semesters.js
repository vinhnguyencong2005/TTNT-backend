const express = require('express');
const router = express.Router();
const controller = require('../controllers/semesterController');
const authMiddleware = require('../middleware/auth');

// GET /semesters — Lấy tất cả semesters (tất cả authenticated users)
router.get('/', authMiddleware, controller.getAll);

// GET /semesters/:id — Lấy 1 semester
router.get('/:id', authMiddleware, controller.getById);

// POST /semesters — Tạo semester mới (chỉ admin - role 3)
router.post('/', authMiddleware, controller.create);

// PUT /semesters/:id — Cập nhật semester (chỉ admin - role 3)
router.put('/:id', authMiddleware, controller.update);

// DELETE /semesters/:id — Xóa semester (chỉ admin - role 3)
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
