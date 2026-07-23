const express = require('express');
const router = express.Router();
const controller = require('../controllers/facultyController');
const authMiddleware = require('../middleware/auth');

// GET /faculties — Lấy tất cả faculties (chỉ admin)
router.get('/', authMiddleware, controller.getAll);

// GET /faculties/:id — Lấy faculty theo ID
router.get('/:id', authMiddleware, controller.getById);

// POST /faculties — Tạo faculty mới (chỉ admin)
router.post('/', authMiddleware, controller.create);

// PUT /faculties/:id — Cập nhật faculty (chỉ admin)
router.put('/:id', authMiddleware, controller.update);

// DELETE /faculties/:id — Xoá faculty (chỉ admin)
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
