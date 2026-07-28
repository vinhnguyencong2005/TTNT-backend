const User = require('../models/userModel');
const Exam = require('../models/examModel');
const StudentRequest = require('../models/requestModel');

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

    if (String(getAuthenticatedUserRole(req)) !== '3') {
      return res.status(403).json({ error: 'Only users with role 3 can view all users' });
    }

    const users = await User.findAll();
    res.json(users);
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    if (String(getAuthenticatedUserRole(req)) !== '3') {
      return res.status(403).json({ error: 'Only users with role 3 can use this feature' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const user = await User.findById(currentUserId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Format date_of_birth nếu có
    let formattedDob = user.date_of_birth;
    if (user.date_of_birth) {
      try {
        const d = new Date(user.date_of_birth);
        if (!isNaN(d.getTime())) {
          const day = String(d.getDate()).padStart(2, '0');
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const year = d.getFullYear();
          formattedDob = `${day}/${month}/${year}`;
        }
      } catch (_) {}
    }

    // Format gender từ ENUM('0','1') -> chữ Nam/Nữ
    const formattedGender = String(user.gender) === '1' ? 'Nam' : String(user.gender) === '0' ? 'Nữ' : 'Chưa cập nhật';

    res.json({
      ...user,
      date_of_birth: formattedDob,
      gender: formattedGender
    });
  } catch (err) {
    next(err);
  }
};

exports.getClassesByUserId = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const classes = await User.findClassesByUserId(currentUserId);
    res.json(classes);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const id = await User.create(req.body);
    res.status(201).json({ id });
  } catch (err) {
    if (err.statusCode === 409) {
      return res.status(409).json({ error: err.message });
    }
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    if (String(req.params.id) !== String(currentUserId)) {
      return res.status(403).json({ error: 'You can only update your own profile' });
    }

    const ok = await User.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    if (String(req.params.id) !== String(currentUserId)) {
      return res.status(403).json({ error: 'You can only delete your own profile' });
    }

    const ok = await User.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

exports.getDeadlines = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const ClassItem = require('../models/classModel');

    const classes = await User.findClassesByUserId(currentUserId);
    if (classes.length === 0) {
      return res.json([]);
    }

    const deadlines = [];

    await Promise.all(classes.map(async (cls) => {
      const content = await ClassItem.view(cls.class_id);
      const quizzes = content.quizzes || [];

      quizzes.forEach(quiz => {
        if (quiz.deadline_time) {
          deadlines.push({
            id: `quiz-${quiz.quiz_id}`,
            title: `${quiz.title} - ${cls.class_code}`,
            type: 'quiz',
            start: quiz.deadline_time,
            open_time: quiz.open_time,
            deadline_time: quiz.deadline_time,
            course_name: cls.course_name,
            class_id: cls.class_id,
            url: `/lms/quiz/${quiz.quiz_id}`
          });
        }
      });
    }));

    deadlines.sort((a, b) => new Date(a.start) - new Date(b.start));
    res.json(deadlines);
  } catch (err) {
    next(err);
  }
};

// GET /users/exams?semester=semester_id
exports.getExams = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const semesterId = req.query.semester || null;
    const exams = await Exam.findByStudentId(currentUserId, semesterId);
    res.json(exams);
  } catch (err) {
    next(err);
  }
};

// GET /users/requests
exports.getRequests = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const requests = await StudentRequest.findByStudentId(currentUserId);
    res.json(requests);
  } catch (err) {
    next(err);
  }
};

// POST /users/requests
exports.createRequest = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { reason, location, class_id, request_code } = req.body;
    if (!reason || !location) {
      return res.status(400).json({ error: 'reason and location are required' });
    }

    const requestCode = request_code || ('REQ' + Math.floor(100000 + Math.random() * 900000));
    const requestId = await StudentRequest.create({
      student_id: currentUserId,
      request_code: requestCode,
      reason,
      location,
      status: 'Đang xử lý',
      class_id: class_id || null
    });

    res.status(201).json({
      request_id: requestId,
      student_id: currentUserId,
      request_code: requestCode,
      reason,
      location,
      class_id: class_id || null,
      status: 'Đang xử lý',
      created_at: new Date().toISOString()
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /users/requests/:id
exports.deleteRequest = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const requestId = req.params.id;
    const ok = await StudentRequest.delete(requestId, currentUserId);
    if (!ok) {
      return res.status(400).json({ error: 'Không thể hủy đơn (Đơn không tồn tại hoặc đã được xử lý).' });
    }

    res.json({ success: true, message: 'Đã hủy phiếu yêu cầu thành công.' });
  } catch (err) {
    next(err);
  }
};
