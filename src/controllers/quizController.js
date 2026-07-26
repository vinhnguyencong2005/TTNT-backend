const Quiz = require('../models/quizModel');
const Question = require('../models/questionModel');
const QuestionOption = require('../models/questionOptionModel');

const getAuthenticatedUserId = (req) => {
  const user = req.user || {};
  return user.user_id ?? user.sub;
};

const getAuthenticatedUserRole = (req) => {
  const user = req.user || {};
  return user.role ?? null;
};

const requireAuthenticatedUser = (req, res) => {
  const currentUserId = getAuthenticatedUserId(req);
  if (!currentUserId) {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }
  return currentUserId;
};

// GET /quizzes — Lấy tất cả quizzes, hoặc lọc theo ?chapter_id=
exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { chapter_id } = req.query;

    let items;
    if (chapter_id) {
      items = await Quiz.findByChapterId(chapter_id);
    } else {
      items = await Quiz.findAll();
    }

    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET /quizzes/:id — Lấy 1 quiz theo ID
exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await Quiz.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Quiz not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
};

// GET /quizzes/:id/questions — Lấy quiz kèm tất cả câu hỏi và options
exports.getWithQuestions = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    // Lấy tất cả câu hỏi của quiz
    const questions = await Question.findByQuizId(req.params.id);

    // Lấy options cho từng câu hỏi song song
    const userRole = String(getAuthenticatedUserRole(req));
    const isPrivileged = userRole === '2' || userRole === '3';

    const showAnswersMode = quiz.show_answers_mode || 'AFTER_DEADLINE';
    const isDeadlinePassed = !quiz.deadline_time || new Date() >= new Date(quiz.deadline_time);
    const canSeeCorrect = isPrivileged || showAnswersMode === 'ALWAYS' || (showAnswersMode === 'AFTER_DEADLINE' && isDeadlinePassed);

    const questionsWithOptions = await Promise.all(
      questions.map(async (q) => {
        const options = await QuestionOption.findByQuestionId(q.question_id);

        let correctArr = q.correct_answer_indexes;
        if (typeof correctArr === 'string') {
          try { correctArr = JSON.parse(correctArr); } catch (_) {}
        }
        const isMulti = Array.isArray(correctArr) && correctArr.length > 1;

        // Ẩn đáp án đúng với sinh viên nếu chưa tới thời điểm cho phép xem, nhưng giữ lại cờ is_multiple_choice
        const questionData = canSeeCorrect ? {
          ...q,
          is_multiple_choice: isMulti
        } : {
          ...q,
          is_multiple_choice: isMulti,
          correct_answer_indexes: undefined,
          short_answer_key: undefined
        };
        return { ...questionData, options };
      })
    );

    res.json({ ...quiz, questions: questionsWithOptions });
  } catch (err) {
    next(err);
  }
};

// POST /quizzes — Tạo quiz mới (chỉ role 2, 3)
exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can create quizzes' });
    }

    const { chapter_id, title } = req.body;
    if (!chapter_id || !title) {
      return res.status(400).json({ error: 'chapter_id và title là bắt buộc' });
    }

    const id = await Quiz.create(req.body);
    res.status(201).json({ quiz_id: id });
  } catch (err) {
    next(err);
  }
};

// PUT /quizzes/:id — Cập nhật quiz (chỉ role 2, 3)
exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can update quizzes' });
    }

    const ok = await Quiz.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Quiz not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// DELETE /quizzes/:id — Xóa quiz (chỉ role 2, 3)
exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can delete quizzes' });
    }

    const ok = await Quiz.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Quiz not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
