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

// GET /questions — Lấy tất cả questions, hoặc lọc theo ?quiz_id=
exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { quiz_id } = req.query;

    let items;
    if (quiz_id) {
      items = await Question.findByQuizId(quiz_id);
    } else {
      items = await Question.findAll();
    }

    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET /questions/:id — Lấy 1 question theo ID
exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await Question.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Question not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
};

// GET /questions/:id/options — Lấy question kèm options
exports.getWithOptions = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ error: 'Question not found' });

    const options = await QuestionOption.findByQuestionId(req.params.id);

    // Ẩn đáp án đúng với sinh viên
    const userRole = String(getAuthenticatedUserRole(req));
    const isPrivileged = userRole === '2' || userRole === '3';
    const questionData = isPrivileged ? question : {
      ...question,
      correct_answer_indexes: undefined,
      short_answer_key: undefined
    };

    res.json({ ...questionData, options });
  } catch (err) {
    next(err);
  }
};

// POST /questions — Tạo question mới (chỉ role 2, 3)
exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can create questions' });
    }

    const { quiz_id, question_type, description } = req.body;
    if (!quiz_id || !question_type || !description) {
      return res.status(400).json({ error: 'quiz_id, question_type và description là bắt buộc' });
    }

    const id = await Question.create(req.body);
    res.status(201).json({ question_id: id });
  } catch (err) {
    next(err);
  }
};

// PUT /questions/:id — Cập nhật question (chỉ role 2, 3)
exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can update questions' });
    }

    const ok = await Question.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Question not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// DELETE /questions/:id — Xóa question (chỉ role 2, 3)
exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can delete questions' });
    }

    const ok = await Question.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Question not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
