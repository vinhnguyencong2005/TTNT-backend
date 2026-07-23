const express = require('express');
const router = express.Router();
const controller = require('../controllers/quizController');
const authMiddleware = require('../middleware/auth');

// GET /quizzes?chapter_id=xxx — Lấy tất cả hoặc lọc theo chapter
router.get('/', authMiddleware, controller.getAll);

// GET /quizzes/:id/questions — Lấy quiz kèm câu hỏi và options (cho QuizPage)
router.get('/:id/questions', authMiddleware, controller.getWithQuestions);

// GET /quizzes/:id — Lấy 1 quiz
router.get('/:id', authMiddleware, controller.getById);

// POST /quizzes — Tạo quiz mới (role 2, 3)
router.post('/', authMiddleware, controller.create);

// PUT /quizzes/:id — Cập nhật quiz (role 2, 3)
router.put('/:id', authMiddleware, controller.update);

// DELETE /quizzes/:id — Xóa quiz (role 2, 3)
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
