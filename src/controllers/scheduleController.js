const Schedule = require('../models/scheduleModel');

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

// GET /schedules — Lấy tất cả schedules (chỉ role 2, 3)
exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can view all schedules' });
    }

    const { student_id, week } = req.query;
    let items;

    if (student_id && week) {
      items = await Schedule.findByStudentAndWeek(student_id, week);
    } else if (student_id) {
      items = await Schedule.findByStudentId(student_id);
    } else {
      items = await Schedule.findAll();
    }

    const ClassItem = require('../models/classModel');
    const enrichedItems = await Promise.all(items.map(async (item) => {
      if (item.class_id) {
        try {
          const cls = await ClassItem.findById(item.class_id);
          if (cls) {
            return {
              ...item,
              week: item.week || 1,
              course_name: cls.course_name || cls.course_code || `Khóa học ${cls.course_id}`,
              course_code: cls.course_code,
              class_code: cls.class_code
            };
          }
        } catch (_) {}
      }
      return {
        ...item,
        week: item.week || 1
      };
    }));

    res.json(enrichedItems);
  } catch (err) {
    next(err);
  }
};

// GET /schedules/my — Sinh viên xem lịch học của mình
exports.getMySchedule = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { week } = req.query;
    let items;

    if (week) {
      items = await Schedule.findByStudentAndWeek(currentUserId, week);
    } else {
      items = await Schedule.findByStudentId(currentUserId);
    }

    const ClassItem = require('../models/classModel');
    const enrichedItems = await Promise.all(items.map(async (item) => {
      if (item.class_id) {
        try {
          const cls = await ClassItem.findById(item.class_id);
          if (cls) {
            return {
              ...item,
              week: item.week || 1,
              course_name: cls.course_name || cls.course_code || `Khóa học ${cls.course_id}`,
              course_code: cls.course_code,
              class_code: cls.class_code
            };
          }
        } catch (_) {}
      }
      return {
        ...item,
        week: item.week || 1
      };
    }));

    res.json(enrichedItems);
  } catch (err) {
    next(err);
  }
};

// GET /schedules/:id — Lấy 1 schedule theo ID
exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await Schedule.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Schedule not found' });

    // Sinh viên chỉ xem lịch của mình
    const userRole = String(getAuthenticatedUserRole(req));
    const isPrivileged = userRole === '2' || userRole === '3';
    if (!isPrivileged && String(item.student_id) !== String(currentUserId)) {
      return res.status(403).json({ error: 'You can only view your own schedule' });
    }

    res.json(item);
  } catch (err) {
    next(err);
  }
};

// POST /schedules — Tạo schedule mới (chỉ role 2, 3)
exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can create schedules' });
    }

    const { class_id, student_id, day_of_week, start_slot, end_slot, week } = req.body;
    if (!class_id || !student_id || !day_of_week || !start_slot || !end_slot || !week) {
      return res.status(400).json({
        error: 'class_id, student_id, day_of_week, start_slot, end_slot và week là bắt buộc'
      });
    }

    const id = await Schedule.create(req.body);
    res.status(201).json({ schedule_id: id });
  } catch (err) {
    next(err);
  }
};

// PUT /schedules/:id — Cập nhật schedule (chỉ role 2, 3)
exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can update schedules' });
    }

    const ok = await Schedule.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Schedule not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// DELETE /schedules/:id — Xóa schedule (chỉ role 2, 3)
exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can delete schedules' });
    }

    const ok = await Schedule.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Schedule not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
