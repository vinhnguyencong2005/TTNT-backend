const Chapter = require('../models/chapterModel');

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

// GET /chapters — Lấy tất cả chapters
exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const items = await Chapter.findAll();
    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET /chapters/:id — Lấy 1 chapter theo ID
exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await Chapter.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Chapter not found' });

    // Kiểm tra user có quyền truy cập class chứa chapter này không
    const userRole = String(getAuthenticatedUserRole(req));
    const isPrivileged = userRole === '2' || userRole === '3';
    if (!isPrivileged) {
      const canAccess = await Chapter.canAccess(item.class_id, currentUserId);
      if (!canAccess) {
        return res.status(403).json({ error: 'You are not allowed to access this chapter' });
      }
    }

    res.json(item);
  } catch (err) {
    next(err);
  }
};

// POST /chapters — Tạo chapter mới (chỉ role 2, 3)
exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can create chapters' });
    }

    const { class_id, chapter_name, chapter_order } = req.body;
    if (!class_id || !chapter_name || chapter_order == null) {
      return res.status(400).json({ error: 'class_id, chapter_name và chapter_order là bắt buộc' });
    }

    // Giảng viên (role 2) chỉ được tạo chapter cho lớp mình sở hữu
    if (userRole === '2') {
      const canAccess = await Chapter.canAccess(class_id, currentUserId);
      if (!canAccess) {
        return res.status(403).json({ error: 'You are not the owner of this class' });
      }
    }

    const id = await Chapter.create(req.body);
    res.status(201).json({ chapter_id: id });
  } catch (err) {
    next(err);
  }
};

// PUT /chapters/:id — Cập nhật chapter (chỉ role 2, 3)
exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can update chapters' });
    }

    const { class_id, chapter_name, chapter_order } = req.body;
    if (!class_id && !chapter_name && chapter_order == null) {
      return res.status(400).json({ error: 'Cần ít nhất một trường để cập nhật' });
    }

    // Kiểm tra chapter tồn tại và quyền truy cập class
    const existing = await Chapter.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Chapter not found' });

    if (userRole === '2') {
      const canAccess = await Chapter.canAccess(existing.class_id, currentUserId);
      if (!canAccess) {
        return res.status(403).json({ error: 'You are not the owner of this class' });
      }
    }

    const ok = await Chapter.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Chapter not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// DELETE /chapters/:id — Xoá chapter (chỉ role 2, 3)
exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can delete chapters' });
    }

    // Kiểm tra chapter tồn tại và quyền truy cập class
    const existing = await Chapter.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Chapter not found' });

    if (userRole === '2') {
      const canAccess = await Chapter.canAccess(existing.class_id, currentUserId);
      if (!canAccess) {
        return res.status(403).json({ error: 'You are not the owner of this class' });
      }
    }

    const ok = await Chapter.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Chapter not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
