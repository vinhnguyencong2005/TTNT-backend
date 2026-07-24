const SystemAnnouncement = require('../models/systemAnnouncementModel');

const getUser = (req) => req.user || {};

// GET /system-announcements — Lấy danh sách thông báo toàn hệ thống (tất cả roles)
exports.getAll = async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const offset = Number(req.query.offset) || 0;
    const items = await SystemAnnouncement.findAll({ limit, offset });
    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET /system-announcements/:id — Xem chi tiết 1 thông báo
exports.getOne = async (req, res, next) => {
  try {
    const item = await SystemAnnouncement.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Thông báo không tồn tại.' });
    res.json(item);
  } catch (err) {
    next(err);
  }
};

// POST /system-announcements — Tạo thông báo mới (chỉ Admin role 3)
exports.create = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!user.user_id) return res.status(401).json({ error: 'Unauthorized' });
    if (String(user.role) !== '3') {
      return res.status(403).json({ error: 'Chỉ Admin mới được tạo thông báo hệ thống.' });
    }

    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: 'title và content là bắt buộc.' });
    }

    const id = await SystemAnnouncement.create({
      title: title.trim(),
      content: content.trim(),
      author_id: user.user_id
    });

    res.status(201).json({ announcement_id: id, message: 'Tạo thông báo thành công.' });
  } catch (err) {
    next(err);
  }
};

// DELETE /system-announcements/:id — Xóa thông báo (chỉ Admin role 3)
exports.remove = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!user.user_id) return res.status(401).json({ error: 'Unauthorized' });
    if (String(user.role) !== '3') {
      return res.status(403).json({ error: 'Chỉ Admin mới được xóa thông báo hệ thống.' });
    }

    const ok = await SystemAnnouncement.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Thông báo không tồn tại.' });

    res.json({ success: true, message: 'Xóa thông báo thành công.' });
  } catch (err) {
    next(err);
  }
};
