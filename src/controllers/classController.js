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
    const userRole = String(getAuthenticatedUserRole(req) || '').toLowerCase();
    const isAdmin = userRole === '3' || userRole === 'admin';
    const canAccess = isAdmin || await ClassItem.canAccess(classId, currentUserId);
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
    const updatedClass = await ClassItem.findById(classId);
    res.json({ success: true, message: 'Đã cập nhật thông tin lớp học phần thành công.', class: updatedClass });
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

// PUT/PATCH /classes/:id/finalize — Giảng viên chốt bảng điểm lớp học phần (is_finalized = true) gửi P.ĐT
exports.finalizeGrades = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ Giảng viên và Admin mới có quyền chốt điểm lớp học phần' });
    }

    const classId = req.params.id;

    // Giảng viên (role 2) chỉ được chốt điểm cho lớp mình phụ trách
    if (userRole === '2') {
      const [ownerCheck] = await db.query(
        'SELECT 1 FROM Classes WHERE class_id = ? AND owner_id = ?',
        [classId, currentUserId]
      );
      if (!ownerCheck || ownerCheck.length === 0) {
        return res.status(403).json({ error: 'Bạn không phải giảng viên phụ trách lớp học phần này' });
      }
    }

    let is_finalized = req.body.is_finalized;
    if (typeof is_finalized !== 'boolean') {
      if (req.body.is_finalized === 'false' || req.body.is_finalized === 0) {
        is_finalized = false;
      } else {
        is_finalized = true;
      }
    }

    const [result] = await db.query(
      'UPDATE Classes SET is_finalized = ? WHERE class_id = ?',
      [is_finalized, classId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Lớp học không tồn tại' });
    }

    res.json({
      success: true,
      class_id: Number(classId),
      is_finalized,
      message: is_finalized
        ? 'Đã chốt bảng điểm lớp học phần thành công và gửi lên Phòng Đào Tạo.'
        : 'Đã mở lại bảng điểm lớp học phần.'
    });
  } catch (err) {
    next(err);
  }
};

// PUT/PATCH /classes/:id/publish-grades — Admin (Phòng Đào Tạo) / Giảng viên duyệt công bố điểm chính thức
exports.updatePublishGrades = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ Admin (Phòng Đào Tạo) và Giảng viên mới có quyền duyệt công bố điểm' });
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
      if (req.body.is_grades_published === 'false' || req.body.is_grades_published === 0) {
        is_grades_published = false;
      } else {
        is_grades_published = true;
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
      class_id: Number(classId),
      is_grades_published,
      message: is_grades_published ? 'Đã duyệt công bố bảng điểm chính thức.' : 'Đã tạm ẩn bảng điểm chính thức.'
    });
  } catch (err) {
    next(err);
  }
};

// POST /classes/:id/admin-enroll — Cho phép Admin đăng ký bổ sung học phần cho một sinh viên cụ thể vào lớp học
exports.adminEnrollStudent = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ Admin (Phòng Đào Tạo) mới có quyền đăng ký bổ sung học phần cho sinh viên.' });
    }

    const classId = req.params.id;
    const targetStudentId = req.body.student_id || req.body.studentId || req.body.user_id;

    if (!targetStudentId) {
      return res.status(400).json({ error: 'Mã số sinh viên (student_id) là bắt buộc.' });
    }

    const classItem = await ClassItem.findById(classId);
    if (!classItem) {
      return res.status(404).json({ error: 'Lớp học phần không tồn tại.' });
    }

    const [userRows] = await db.query(
      'SELECT user_id, user_name, email FROM Users WHERE user_id = ?',
      [targetStudentId]
    );
    if (!userRows || userRows.length === 0) {
      return res.status(404).json({ error: `Không tìm thấy sinh viên có mã số ${targetStudentId} trong hệ thống.` });
    }

    const [enrolledCheck] = await db.query(
      'SELECT 1 FROM Student_in_class WHERE class_id = ? AND student_id = ?',
      [classId, targetStudentId]
    );
    if (enrolledCheck.length > 0) {
      return res.status(400).json({ error: `Sinh viên #${targetStudentId} (${userRows[0].user_name}) đã có trong danh sách lớp học phần này.` });
    }

    await db.query(
      'INSERT INTO Student_in_class (class_id, student_id) VALUES (?, ?)',
      [classId, targetStudentId]
    );
    await db.query(
      'UPDATE Classes SET current_student = current_student + 1 WHERE class_id = ?',
      [classId]
    );

    res.status(200).json({
      success: true,
      message: `Đã đăng ký bổ sung sinh viên ${userRows[0].user_name} (${targetStudentId}) vào lớp học phần thành công!`,
      class_id: Number(classId),
      student_id: Number(targetStudentId),
      student_name: userRows[0].user_name
    });
  } catch (err) {
    next(err);
  }
};

// POST /classes/:id/admin-unenroll — Cho phép Admin hủy/rút đăng ký môn học của sinh viên khỏi lớp
exports.adminUnenrollStudent = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ Admin (Phòng Đào Tạo) mới có quyền rút đăng ký môn học của sinh viên.' });
    }

    const classId = req.params.id;
    const targetStudentId = req.body.student_id || req.body.studentId || req.body.user_id;

    if (!targetStudentId) {
      return res.status(400).json({ error: 'Mã số sinh viên (student_id) là bắt buộc.' });
    }

    const ok = await ClassItem.unenrollStudent(classId, targetStudentId);
    if (!ok) {
      return res.status(404).json({ error: 'Sinh viên chưa đăng ký lớp này hoặc lớp không tồn tại.' });
    }

    res.json({
      success: true,
      message: `Đã rút đăng ký môn học của sinh viên #${targetStudentId} khỏi lớp thành công!`,
      class_id: Number(classId),
      student_id: Number(targetStudentId)
    });
  } catch (err) {
    next(err);
  }
};
