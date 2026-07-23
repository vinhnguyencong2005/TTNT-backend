const Announcement = require('../models/announcementModel');

const getAuthenticatedUserId = (req) => {
  const user = req.user || {};
  return user.user_id ?? user.sub;
};

const getAuthenticatedUserRole = (req) => {
  const user = req.user || {};
  return user.role ?? null;
};

// GET /announcements?class_id=xxx
exports.getAll = async (req, res, next) => {
  try {
    const { class_id } = req.query;
    if (!class_id) {
      return res.status(400).json({ error: 'class_id parameter is required' });
    }
    const items = await Announcement.findByClassId(class_id);
    res.json(items);
  } catch (err) {
    next(err);
  }
};

// POST /announcements (role 2, 3)
exports.create = async (req, res, next) => {
  try {
    const currentUserId = getAuthenticatedUserId(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ giảng viên và admin mới được tạo thông báo lớp học.' });
    }

    const { class_id, title, content } = req.body;
    if (!class_id || !title || !content) {
      return res.status(400).json({ error: 'class_id, title và content là bắt buộc.' });
    }

    const currentUser = req.user || {};
    const authorName = currentUser.user_name || 'Giảng viên';

    const id = await Announcement.create({
      class_id,
      title: title.trim(),
      content: content.trim(),
      author_name: authorName
    });

    res.status(201).json({ announcement_id: id });
  } catch (err) {
    next(err);
  }
};

// DELETE /announcements/:id (role 2, 3)
exports.remove = async (req, res, next) => {
  try {
    const currentUserId = getAuthenticatedUserId(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ giảng viên và admin mới được xóa thông báo.' });
    }

    const ok = await Announcement.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Thông báo không tồn tại.' });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
