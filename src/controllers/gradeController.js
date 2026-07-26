const Grade = require('../models/gradeModel');
const db = require('../db');

exports.getAll = async (req, res, next) => {
  try {
    const items = await Grade.findAll();
    res.json(items);
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const item = await Grade.findByComposite(req.params.classId, req.params.studentId);
    if (!item) return res.status(404).json({ error: 'Grade not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
};

// Lấy điểm của user hiện tại (từ token) theo class_id
// Giảng viên/Admin có thể truyền thêm ?studentId=xxx để xem điểm sinh viên khác
exports.getGrades = async (req, res, next) => {
  try {
    const currentUser = req.user || {};
    const currentUserId = currentUser.user_id ?? currentUser.sub;
    const userRole = String(currentUser.role ?? '');

    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const classId = req.params.classId;
    const isLmsView = req.query.lms === 'true';

    // 1. Cờ is_grades_published (Boolean) chỉ dùng riêng để Giảng viên bật/tắt cho Sinh viên xem điểm thành phần trong giao diện môn học LMS (/lms/course/:id)
    if (userRole === '1' && isLmsView) {
      const [classRows] = await db.query(
        'SELECT is_grades_published FROM Classes WHERE class_id = ?',
        [classId]
      );
      if (!classRows || classRows.length === 0) {
        return res.status(404).json({ error: 'Lớp học không tồn tại.' });
      }
      if (!classRows[0].is_grades_published) {
        return res.status(403).json({ error: 'Điểm thành phần môn học này chưa được Giảng viên mở cho phép xem trong LMS.' });
      }
    }

    // 2. Tại trang Bảng điểm Tổng kết Sinh viên (Scoreboard / my-transcript):
    // BỎ KIỂM TRA cờ is_grades_published của LMS.
    let targetStudentId;
    if ((userRole === '2' || userRole === '3') && req.query.studentId) {
      targetStudentId = req.query.studentId;
    } else {
      targetStudentId = currentUserId;
    }

    const grade = await Grade.findByUserAndClass(classId, targetStudentId);
    if (!grade) {
      return res.status(404).json({ error: 'Không tìm thấy điểm cho lớp học này.' });
    }

    res.json(grade);
  } catch (err) {
    next(err);
  }
};

// Chỉ Giảng viên là owner của lớp (role=2) hoặc Admin (role=3) mới được tạo điểm
exports.create = async (req, res, next) => {
  try {
    const currentUser = req.user || {};
    const currentUserId = currentUser.user_id ?? currentUser.sub;
    const userRole = String(currentUser.role ?? '');

    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Sinh viên (role=1) không được phép tạo điểm
    if (userRole === '1') {
      return res.status(403).json({ error: 'Sinh viên không có quyền tạo điểm.' });
    }

    const classId = req.body.class_id;

    // Giảng viên (role=2) chỉ được tạo điểm cho lớp mình phụ trách
    if (userRole === '2') {
      const [ownerCheck] = await require('../db').query(
        'SELECT 1 FROM Classes WHERE class_id = ? AND owner_id = ?',
        [classId, currentUserId]
      );
      if (!ownerCheck || ownerCheck.length === 0) {
        return res.status(403).json({ error: 'Bạn không phải giảng viên phụ trách lớp này.' });
      }
    }

    // Admin (role=3) được tạo điểm cho tất cả — không cần kiểm tra thêm
    const item = await Grade.create(req.body);
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
};

// Chỉ Giảng viên là owner của lớp (role=2) hoặc Admin (role=3) mới được cập nhật điểm
exports.update = async (req, res, next) => {
  try {
    const currentUser = req.user || {};
    const currentUserId = currentUser.user_id ?? currentUser.sub;
    const userRole = String(currentUser.role ?? '');

    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Sinh viên (role=1) không được phép cập nhật điểm
    if (userRole === '1') {
      return res.status(403).json({ error: 'Sinh viên không có quyền cập nhật điểm.' });
    }

    const { classId, studentId } = req.params;

    // Giảng viên (role=2) chỉ được cập nhật điểm của lớp mình phụ trách (owner_id = mình)
    if (userRole === '2') {
      const [ownerCheck] = await require('../db').query(
        'SELECT 1 FROM Classes WHERE class_id = ? AND owner_id = ?',
        [classId, currentUserId]
      );
      if (!ownerCheck || ownerCheck.length === 0) {
        return res.status(403).json({ error: 'Bạn không phải giảng viên phụ trách lớp này.' });
      }
    }

    // Admin (role=3) được cập nhật tất cả — không cần kiểm tra thêm
    const ok = await Grade.update(classId, studentId, req.body);
    if (!ok) return res.status(404).json({ error: 'Không tìm thấy điểm cho sinh viên này trong lớp.' });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// Chỉ Giảng viên là owner của lớp (role=2) hoặc Admin (role=3) mới được xóa điểm
exports.remove = async (req, res, next) => {
  try {
    const currentUser = req.user || {};
    const currentUserId = currentUser.user_id ?? currentUser.sub;
    const userRole = String(currentUser.role ?? '');

    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Sinh viên (role=1) không được phép xóa điểm
    if (userRole === '1') {
      return res.status(403).json({ error: 'Sinh viên không có quyền xóa điểm.' });
    }

    const { classId, studentId } = req.params;

    // Giảng viên (role=2) chỉ được xóa điểm của lớp mình phụ trách
    if (userRole === '2') {
      const [ownerCheck] = await require('../db').query(
        'SELECT 1 FROM Classes WHERE class_id = ? AND owner_id = ?',
        [classId, currentUserId]
      );
      if (!ownerCheck || ownerCheck.length === 0) {
        return res.status(403).json({ error: 'Bạn không phải giảng viên phụ trách lớp này.' });
      }
    }

    // Admin (role=3) được xóa tất cả — không cần kiểm tra thêm
    const ok = await Grade.remove(classId, studentId);
    if (!ok) return res.status(404).json({ error: 'Không tìm thấy điểm cho sinh viên này trong lớp.' });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// Lấy danh sách điểm của TẤT CẢ sinh viên trong lớp (role 2, 3)
exports.getClassGrades = async (req, res, next) => {
  try {
    const currentUser = req.user || {};
    const currentUserId = currentUser.user_id ?? currentUser.sub;
    const userRole = String(currentUser.role ?? '');

    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ giảng viên và admin mới có quyền xem danh sách điểm lớp học.' });
    }

    const classId = req.params.classId;
    const grades = await Grade.findByClassId(classId);
    res.json(grades);
  } catch (err) {
    next(err);
  }
};

// Cập nhật điểm hàng loạt cho sinh viên trong lớp (role 2, 3)
exports.saveBatchGrades = async (req, res, next) => {
  try {
    const currentUser = req.user || {};
    const currentUserId = currentUser.user_id ?? currentUser.sub;
    const userRole = String(currentUser.role ?? '');

    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ giảng viên và admin mới có quyền cập nhật điểm.' });
    }

    const { class_id, grades, publish } = req.body;
    if (!class_id || !Array.isArray(grades)) {
      return res.status(400).json({ error: 'class_id và mảng grades là bắt buộc.' });
    }

    for (const g of grades) {
      if (g.student_id) {
        await Grade.upsertGrade(class_id, g.student_id, g);
      }
    }

    if (publish) {
      await db.query('UPDATE Classes SET is_grades_published = true WHERE class_id = ?', [class_id]);
    }

    res.json({ success: true, message: 'Đã lưu điểm thành công!' });
  } catch (err) {
    next(err);
  }
};
