const SystemResource = require('../models/systemResourceModel');

// GET /system-resources — Lấy danh sách biểu mẫu & tài liệu đào tạo hiển thị cho Giảng viên (và Admin)
exports.getAll = async (req, res, next) => {
  try {
    const resources = await SystemResource.findAll();
    res.json(resources);
  } catch (err) {
    next(err);
  }
};

// POST /system-resources — Dành cho Admin tải lên / đăng phát hành biểu mẫu mới
exports.create = async (req, res, next) => {
  try {
    const currentUser = req.user || {};
    const currentUserId = currentUser.user_id ?? currentUser.sub;
    const userRole = String(currentUser.role ?? '');

    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ Admin (Phòng Đào tạo) mới có quyền phát hành biểu mẫu mới.' });
    }

    const { name, file_url, category, file_size } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Tên biểu mẫu / tài liệu là bắt buộc.' });
    }

    const newId = await SystemResource.create({
      name: name.trim(),
      file_url: file_url || '#',
      category: category || 'Giảng viên',
      file_size: file_size || '1.2 MB'
    });

    const created = await SystemResource.findById(newId);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
};

// DELETE /system-resources/:id — Dành cho Admin xóa biểu mẫu
exports.remove = async (req, res, next) => {
  try {
    const currentUser = req.user || {};
    const currentUserId = currentUser.user_id ?? currentUser.sub;
    const userRole = String(currentUser.role ?? '');

    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ Admin (Phòng Đào tạo) mới có quyền xóa biểu mẫu.' });
    }

    const id = req.params.id;
    const ok = await SystemResource.remove(id);
    if (!ok) {
      return res.status(404).json({ error: 'Không tìm thấy biểu mẫu cần xóa.' });
    }

    res.json({ success: true, message: 'Đã xóa biểu mẫu thành công.', resource_id: Number(id) });
  } catch (err) {
    next(err);
  }
};
