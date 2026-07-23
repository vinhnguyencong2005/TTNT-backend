const ClassItem = require('../models/classModel');
const db = require('../db');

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
    if (!currentUserId) {
      return;
    }

    const items = await ClassItem.findAll();
    res.json(items);
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) {
      return;
    }

    const classId = req.params.id;
    const canAccess = await ClassItem.canAccess(classId, currentUserId);
    if (!canAccess) {
      return res.status(403).json({ error: 'You are not allowed to access this class' });
    }

    const item = await ClassItem.findById(classId);
    if (!item) return res.status(404).json({ error: 'Class not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) {
      return;
    }

    if (String(getAuthenticatedUserRole(req)) !== '3') {
      return res.status(403).json({ error: 'Only users with role 3 can create classes' });
    }

    const payload = {
      ...req.body,
      owner_id: req.body.owner_id ?? currentUserId
    };

    const id = await ClassItem.create(payload);
    res.status(201).json({ id, owner_id: payload.owner_id });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) {
      return;
    }

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ giảng viên và admin mới có quyền cập nhật thông tin lớp học' });
    }

    const classId = req.params.id;

    // Giảng viên (role 2) chỉ được cập nhật lớp do mình phụ trách
    if (userRole === '2') {
      const [ownerCheck] = await db.query(
        'SELECT 1 FROM Classes WHERE class_id = ? AND owner_id = ?',
        [classId, currentUserId]
      );
      if (!ownerCheck || ownerCheck.length === 0) {
        return res.status(403).json({ error: 'Bạn không phải giảng viên phụ trách lớp này' });
      }
    }

    const ok = await ClassItem.update(classId, req.body);
    if (!ok) return res.status(404).json({ error: 'Class not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) {
      return;
    }

    if (String(getAuthenticatedUserRole(req)) !== '3') {
      return res.status(403).json({ error: 'Only users with role 3 can delete classes' });
    }

    const ok = await ClassItem.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Class not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

exports.view = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) {
      return;
    }

    const classId = req.params.id;
    const userRole = String(getAuthenticatedUserRole(req));

    const isPrivileged = userRole === '2' || userRole === '3';
    if (!isPrivileged) {
      const canAccess = await ClassItem.canAccess(classId, currentUserId);
      if (!canAccess) {
        return res.status(403).json({ error: 'You are not allowed to access this class' });
      }
    }

    const item = await ClassItem.findById(classId);
    if (!item) return res.status(404).json({ error: 'Class not found' });

    const content = await ClassItem.view(classId);

    res.json({
      class: item,
      ...content
    });
  } catch (err) {
    next(err);
  }
};

// POST /classes/enroll
exports.enroll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { class_id } = req.body;
    const studentId = req.body.student_id || currentUserId;
    if (!class_id) {
      return res.status(400).json({ error: 'class_id is required' });
    }

    await ClassItem.enrollStudent(class_id, studentId);
    res.json({ message: 'Đăng ký lớp học thành công', class_id, student_id: studentId });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    next(err);
  }
};

// POST /classes/unenroll
exports.unenroll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { class_id } = req.body;
    const studentId = req.body.student_id || currentUserId;
    if (!class_id) {
      return res.status(400).json({ error: 'class_id is required' });
    }

    const ok = await ClassItem.unenrollStudent(class_id, studentId);
    if (!ok) {
      return res.status(400).json({ error: 'Bạn chưa đăng ký lớp học này hoặc lớp học không tồn tại' });
    }

    res.json({ message: 'Hủy đăng ký lớp học thành công', class_id, student_id: studentId });
  } catch (err) {
    next(err);
  }
};

// PUT/PATCH /classes/:id/publish-grades
exports.updatePublishGrades = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ giảng viên và admin mới có quyền cập nhật cờ công bố điểm' });
    }

    const classId = req.params.id;

    // Giảng viên (role 2) chỉ được cập nhật cờ cho lớp mình phụ trách
    if (userRole === '2') {
      const [ownerCheck] = await db.query(
        'SELECT 1 FROM Classes WHERE class_id = ? AND owner_id = ?',
        [classId, currentUserId]
      );
      if (!ownerCheck || ownerCheck.length === 0) {
        return res.status(403).json({ error: 'Bạn không phải giảng viên phụ trách lớp này' });
      }
    }

    let is_grades_published = req.body.is_grades_published;
    if (typeof is_grades_published !== 'boolean') {
      if (req.body.is_grades_published === 'true' || req.body.is_grades_published === 1) {
        is_grades_published = true;
      } else if (req.body.is_grades_published === 'false' || req.body.is_grades_published === 0) {
        is_grades_published = false;
      } else {
        return res.status(400).json({ error: 'is_grades_published (boolean) là bắt buộc' });
      }
    }

    const [result] = await db.query(
      'UPDATE Classes SET is_grades_published = ? WHERE class_id = ?',
      [is_grades_published, classId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Lớp học không tồn tại' });
    }

    res.json({
      success: true,
      class_id: classId,
      is_grades_published,
      message: is_grades_published ? 'Đã công bố bảng điểm' : 'Đã ẩn bảng điểm'
    });
  } catch (err) {
    next(err);
  }
};
