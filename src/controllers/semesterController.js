const Semester = require('../models/semesterModel');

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

// GET /semesters — Lấy tất cả semesters (tất cả authenticated users)
exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const items = await Semester.findAll();
    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET /semesters/:id — Lấy 1 semester theo ID (tất cả authenticated users)
exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await Semester.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Semester not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
};

// POST /semesters — Tạo semester mới (chỉ role 3 - admin)
exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '3') {
      return res.status(403).json({ error: 'Only admins can create semesters' });
    }

    const { semester_id, semester_name, start_week, end_week, year_max_week } = req.body;
    if (!semester_id || !semester_name || start_week == null || end_week == null || year_max_week == null) {
      return res.status(400).json({
        error: 'semester_id, semester_name, start_week, end_week và year_max_week là bắt buộc'
      });
    }

    if (start_week >= end_week) {
      return res.status(400).json({ error: 'start_week phải nhỏ hơn end_week' });
    }

    const id = await Semester.create(req.body);
    res.status(201).json({ semester_id: id || semester_id });
  } catch (err) {
    next(err);
  }
};

// PUT /semesters/:id — Cập nhật semester (chỉ role 3 - admin)
exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '3') {
      return res.status(403).json({ error: 'Only admins can update semesters' });
    }

    const { start_week, end_week } = req.body;
    if (start_week != null && end_week != null && start_week >= end_week) {
      return res.status(400).json({ error: 'start_week phải nhỏ hơn end_week' });
    }

    const ok = await Semester.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Semester not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// DELETE /semesters/:id — Xóa semester (chỉ role 3 - admin)
exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '3') {
      return res.status(403).json({ error: 'Only admins can delete semesters' });
    }

    const ok = await Semester.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Semester not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
