const express = require('express');
const router = express.Router();
const teacherController = require('../controllers/teacherController');
const authMiddleware = require('../middleware/auth');

// GET /teacher/requests/appeals — Lấy danh sách các đơn phúc khảo thuộc lớp học phần do Giảng viên đảm nhận
router.get('/requests/appeals', authMiddleware, teacherController.getAppeals);

// PUT /teacher/requests/appeals/:id/review — Giảng viên rà soát đơn phúc khảo và lưu ghi chú
router.put('/requests/appeals/:id/review', authMiddleware, teacherController.reviewAppeal);

module.exports = router;
