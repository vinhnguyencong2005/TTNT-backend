const Faculty = require('../models/facultyModel');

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

// GET /faculties — Lấy tất cả faculties (chỉ admin)
exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    if (String(getAuthenticatedUserRole(req)) !== '3') {
      return res.status(403).json({ error: 'Only admins can view all faculties' });
    }

    const items = await Faculty.findAll();
    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET /faculties/:id — Lấy faculty theo ID
exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await Faculty.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Faculty not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
};

// POST /faculties — Tạo faculty mới (chỉ admin)
exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    if (String(getAuthenticatedUserRole(req)) !== '3') {
      return res.status(403).json({ error: 'Only admins can create faculties' });
    }

    const id = await Faculty.create(req.body);
    res.status(201).json({ id });
  } catch (err) {
    next(err);
  }
};

// PUT /faculties/:id — Cập nhật faculty (chỉ admin)
exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    if (String(getAuthenticatedUserRole(req)) !== '3') {
      return res.status(403).json({ error: 'Only admins can update faculties' });
    }

    const ok = await Faculty.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Faculty not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// DELETE /faculties/:id — Xoá faculty (chỉ admin)
exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    if (String(getAuthenticatedUserRole(req)) !== '3') {
      return res.status(403).json({ error: 'Only admins can delete faculties' });
    }

    const ok = await Faculty.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Faculty not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
