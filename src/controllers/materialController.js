const Material = require('../models/materialModel');
const Chapter = require('../models/chapterModel');
const { generatePresignedUploadUrl } = require('../services/s3Service');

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

// POST /materials/presigned-url — Sinh S3 presigned URL để Frontend upload trực tiếp lên S3 (0% pass-through backend)
exports.getPresignedUrl = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can upload materials' });
    }

    const { fileName, fileType } = req.body;
    if (!fileName) {
      return res.status(400).json({ error: 'fileName là bắt buộc' });
    }

    const presignedData = await generatePresignedUploadUrl(fileName, fileType);
    res.json(presignedData);
  } catch (err) {
    next(err);
  }
};

// GET /materials — Lấy tất cả materials, hoặc lọc theo ?chapter_id=
exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { chapter_id } = req.query;

    let items;
    if (chapter_id) {
      items = await Material.findByChapterId(chapter_id);
    } else {
      items = await Material.findAll();
    }

    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET /materials/:id — Lấy 1 material theo ID
exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await Material.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Material not found' });

    // Kiểm tra quyền truy cập: sinh viên phải trong lớp
    const userRole = String(getAuthenticatedUserRole(req));
    const isPrivileged = userRole === '2' || userRole === '3';
    if (!isPrivileged && item.chapter_id) {
      const chapter = await Chapter.findById(item.chapter_id);
      if (chapter) {
        const canAccess = await Chapter.canAccess(chapter.class_id, currentUserId);
        if (!canAccess) {
          return res.status(403).json({ error: 'You are not allowed to access this material' });
        }
      }
    }

    res.json(item);
  } catch (err) {
    next(err);
  }
};

// POST /materials — Tạo material mới (chỉ role 2, 3)
exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can create materials' });
    }

    const { chapter_id, title, material_type } = req.body;
    if (!chapter_id || !title || !material_type) {
      return res.status(400).json({ error: 'chapter_id, title và material_type là bắt buộc' });
    }

    // Giảng viên (role 2) phải là owner của lớp
    if (userRole === '2') {
      const chapter = await Chapter.findById(chapter_id);
      if (!chapter) return res.status(404).json({ error: 'Chapter not found' });
      const canAccess = await Chapter.canAccess(chapter.class_id, currentUserId);
      if (!canAccess) {
        return res.status(403).json({ error: 'You are not the owner of this class' });
      }
    }

    const id = await Material.create(req.body);
    res.status(201).json({ material_id: id });
  } catch (err) {
    next(err);
  }
};

// PUT /materials/:id — Cập nhật material (chỉ role 2, 3)
exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can update materials' });
    }

    const existing = await Material.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Material not found' });

    // Giảng viên phải là owner của lớp
    if (userRole === '2' && existing.chapter_id) {
      const chapter = await Chapter.findById(existing.chapter_id);
      if (chapter) {
        const canAccess = await Chapter.canAccess(chapter.class_id, currentUserId);
        if (!canAccess) {
          return res.status(403).json({ error: 'You are not the owner of this class' });
        }
      }
    }

    const ok = await Material.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Material not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// DELETE /materials/:id — Xóa material (chỉ role 2, 3)
exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can delete materials' });
    }

    const existing = await Material.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Material not found' });

    // Giảng viên phải là owner của lớp
    if (userRole === '2' && existing.chapter_id) {
      const chapter = await Chapter.findById(existing.chapter_id);
      if (chapter) {
        const canAccess = await Chapter.canAccess(chapter.class_id, currentUserId);
        if (!canAccess) {
          return res.status(403).json({ error: 'You are not the owner of this class' });
        }
      }
    }

    const ok = await Material.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Material not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
