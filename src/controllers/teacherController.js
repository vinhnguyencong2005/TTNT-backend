const StudentRequest = require('../models/requestModel');

const getAuthenticatedUserId = (req) => {
  const user = req.user || {};
  return user.user_id ?? user.sub;
};

const getAuthenticatedUserRole = (req) => {
  const user = req.user || {};
  return user.role ? String(user.role) : null;
};

const requireTeacherOrAdmin = (req, res) => {
  const currentUserId = getAuthenticatedUserId(req);
  const userRole = getAuthenticatedUserRole(req);

  if (!currentUserId) {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }

  if (userRole !== '2' && userRole !== '3') {
    res.status(403).json({ error: 'Chỉ Giảng viên và Admin mới có quyền truy cập.' });
    return null;
  }

  return currentUserId;
};

// GET /teacher/requests/appeals — Lấy danh sách các đơn phúc khảo của các lớp do Giảng viên phụ trách
exports.getAppeals = async (req, res, next) => {
  try {
    const currentUserId = requireTeacherOrAdmin(req, res);
    if (!currentUserId) return;

    const appeals = await StudentRequest.findByTeacherId(currentUserId);
    res.json(appeals);
  } catch (err) {
    next(err);
  }
};

// PUT /teacher/requests/appeals/:id/review — Giảng viên cập nhật ghi chú rà soát và chuyển trạng thái đơn
exports.reviewAppeal = async (req, res, next) => {
  try {
    const currentUserId = requireTeacherOrAdmin(req, res);
    if (!currentUserId) return;

    const { id } = req.params;
    const { teacher_note } = req.body;

    if (!teacher_note || !teacher_note.trim()) {
      return res.status(400).json({ error: 'Ghi chú rà soát (teacher_note) là bắt buộc.' });
    }

    const existing = await StudentRequest.findById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy đơn phúc khảo này.' });
    }

    const newStatus = 'Giảng viên đã rà soát';
    const success = await StudentRequest.updateTeacherReview(id, {
      teacher_note: teacher_note.trim(),
      status: newStatus
    });

    if (!success) {
      return res.status(500).json({ error: 'Cập nhật ghi chú rà soát thất bại.' });
    }

    res.json({
      success: true,
      message: 'Cập nhật ghi chú rà soát của Giảng viên thành công.',
      request_id: Number(id),
      teacher_note: teacher_note.trim(),
      status: newStatus
    });
  } catch (err) {
    next(err);
  }
};
