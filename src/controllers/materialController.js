const fs = require('fs');
const path = require('path');
const Material = require('../models/materialModel');
const Chapter = require('../models/chapterModel');
const { generatePresignedUploadUrl, deleteS3Object, formatContentLink } = require('../services/s3Service');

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

    // S3 Presigned URL generated using S3Client (supports IAM Instance Profile natively)

    const presignedData = await generatePresignedUploadUrl(fileName, fileType);
    res.json(presignedData);
  } catch (err) {
    console.warn('Lỗi sinh S3 presigned URL, chuyển sang mode local:', err.message);
    res.json({ isLocal: true });
  }
};

// POST /materials/upload-local — Upload file trực tiếp lưu vào server local disk (dành cho chạy local không có S3)
exports.uploadLocal = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can upload materials' });
    }

    const { fileName, fileData } = req.body;
    if (!fileName || !fileData) {
      return res.status(400).json({ error: 'fileName và fileData là bắt buộc' });
    }

    const uploadsDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const ext = path.extname(fileName || '');
    const timestamp = Date.now();
    const safeName = `${timestamp}_${Math.random().toString(36).substring(2, 8)}${ext}`;
    const filePath = path.join(uploadsDir, safeName);

    const base64Data = fileData.replace(/^data:.*?;base64,/, '');
    fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));

    const host = req.get('host');
    const protocol = req.protocol;
    const fileUrl = `${protocol}://${host}/uploads/${safeName}`;

    res.json({ fileUrl, key: `uploads/${safeName}` });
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

    const formattedItems = await Promise.all(
      items.map(async item => ({
        ...item,
        content_link: await formatContentLink(item.content_link)
      }))
    );

    res.json(formattedItems);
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

    item.content_link = await formatContentLink(item.content_link);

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

    // Xóa file thực tế trên đĩa server local hoặc trên S3 bucket
    if (existing.content_link) {
      try {
        if (existing.content_link.includes('/uploads/')) {
          const safeName = existing.content_link.split('/uploads/')[1];
          if (safeName) {
            const filePath = path.join(__dirname, '../../uploads', safeName);
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
            }
          }
        } else if (existing.content_link.includes('materials/')) {
          const key = `materials/${existing.content_link.split('materials/')[1]}`;
          await deleteS3Object(key);
        }
      } catch (fileErr) {
        console.warn('Lỗi xóa file đính kèm của material:', fileErr.message);
      }
    }

    const ok = await Material.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Material not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
