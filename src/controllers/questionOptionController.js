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

// GET /question-options — Lấy tất cả options, hoặc lọc theo ?question_id=
exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { question_id } = req.query;

    let items;
    if (question_id) {
      items = await QuestionOption.findByQuestionId(question_id);
    } else {
      items = await QuestionOption.findAll();
    }

    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET /question-options/:id — Lấy 1 option theo ID
exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await QuestionOption.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Question option not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
};

// POST /question-options — Tạo option mới (chỉ role 2, 3)
exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can create question options' });
    }

    const { question_id, text_content } = req.body;
    if (!question_id || !text_content) {
      return res.status(400).json({ error: 'question_id và text_content là bắt buộc' });
    }

    const id = await QuestionOption.create(req.body);
    res.status(201).json({ option_id: id });
  } catch (err) {
    next(err);
  }
};

// PUT /question-options/:id — Cập nhật option (chỉ role 2, 3)
exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can update question options' });
    }

    const ok = await QuestionOption.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Question option not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// DELETE /question-options/:id — Xóa option (chỉ role 2, 3)
exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can delete question options' });
    }

    const ok = await QuestionOption.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Question option not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
