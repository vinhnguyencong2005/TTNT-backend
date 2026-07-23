const Course = require('../models/courseModel');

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

// GET /courses — Lấy tất cả courses (chỉ admin)
exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    if (String(getAuthenticatedUserRole(req)) !== '3') {
      return res.status(403).json({ error: 'Only admins can view all courses' });
    }

    const items = await Course.findAll();
    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET /courses/:id — Lấy course theo course_code
exports.getByCode = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await Course.findByCode(req.params.id);
    if (!item) return res.status(404).json({ error: 'Course not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
};

// POST /courses — Tạo course mới (chỉ admin)
exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    if (String(getAuthenticatedUserRole(req)) !== '3') {
      return res.status(403).json({ error: 'Only admins can create courses' });
    }

    const id = await Course.create(req.body);
    res.status(201).json({ id });
  } catch (err) {
    next(err);
  }
};

// PUT /courses/:id — Cập nhật course (chỉ admin)
exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    if (String(getAuthenticatedUserRole(req)) !== '3') {
      return res.status(403).json({ error: 'Only admins can update courses' });
    }

    const ok = await Course.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Course not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// DELETE /courses/:id — Xoá course (chỉ admin)
exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    if (String(getAuthenticatedUserRole(req)) !== '3') {
      return res.status(403).json({ error: 'Only admins can delete courses' });
    }

    const ok = await Course.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Course not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
