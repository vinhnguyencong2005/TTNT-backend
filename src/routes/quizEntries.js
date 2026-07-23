const express = require('express');
const router = express.Router();
const controller = require('../controllers/quizEntryController');
const authMiddleware = require('../middleware/auth');

// GET /quiz-entries/my — Sinh viên xem lịch sử làm quiz của mình
router.get('/my', authMiddleware, controller.getMyEntries);

// GET /quiz-entries?quiz_id=xxx — Lấy tất cả entries (role 2, 3)
router.get('/', authMiddleware, controller.getAll);

// GET /quiz-entries/:id — Lấy 1 entry
router.get('/:id', authMiddleware, controller.getById);

// POST /quiz-entries — Bắt đầu làm quiz (tạo entry mới)
router.post('/', authMiddleware, controller.create);

// POST /quiz-entries/:id/submit — Nộp bài quiz
router.post('/:id/submit', authMiddleware, controller.submit);

// POST /quiz-entries/response/:responseId/grade — Chấm điểm câu tự luận
router.post('/response/:responseId/grade', authMiddleware, controller.gradeResponse);

// PUT /quiz-entries/:id — Cập nhật entry (role 2, 3)
router.put('/:id', authMiddleware, controller.update);

// DELETE /quiz-entries/:id — Xóa entry (role 2, 3)
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
