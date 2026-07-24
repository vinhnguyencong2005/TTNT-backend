const Forum = require('../models/forumModel');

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

exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const items = await Forum.findAll();
    res.json(items);
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await Forum.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Forum not found' });

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '3') {
      const hasAccess = await Forum.canUserAccess(item.forum_id, currentUserId);
      if (!hasAccess) {
        return res.status(403).json({ error: 'Bạn không có quyền truy cập diễn đàn này' });
      }
    }

    res.json(item);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ giảng viên và admin mới có quyền tạo diễn đàn' });
    }

    const { chapter_id } = req.body;
    if (userRole === '2') {
      const hasAccess = await Forum.canUserAccessChapter(chapter_id, currentUserId);
      if (!hasAccess) {
        return res.status(403).json({ error: 'Bạn không có quyền tạo diễn đàn trong lớp học này' });
      }
    }

    const id = await Forum.create(req.body);
    res.status(201).json({ id });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ giảng viên và admin mới có quyền chỉnh sửa diễn đàn' });
    }

    const existing = await Forum.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Forum not found' });

    if (userRole === '2') {
      const hasAccess = await Forum.canUserAccess(existing.forum_id, currentUserId);
      if (!hasAccess) {
        return res.status(403).json({ error: 'Bạn không có quyền chỉnh sửa diễn đàn của lớp học này' });
      }
    }

    const ok = await Forum.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Forum not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ giảng viên và admin mới có quyền xóa diễn đàn' });
    }

    const existing = await Forum.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Forum not found' });

    if (userRole === '2') {
      const hasAccess = await Forum.canUserAccess(existing.forum_id, currentUserId);
      if (!hasAccess) {
        return res.status(403).json({ error: 'Bạn không có quyền xóa diễn đàn của lớp học này' });
      }
    }

    const ok = await Forum.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Forum not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

