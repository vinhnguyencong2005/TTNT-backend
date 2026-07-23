const Assignment = require('../models/assignmentModel');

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

    const items = await Assignment.findAll();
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

    if (String(req.params.id) !== String(currentUserId)) {
      return res.status(403).json({ error: 'You can only view your own profile' });
    }

    const item = await Assignment.findByComposite(req.params.courseId, req.params.studentId, req.params.semesterId);
    if (!item) return res.status(404).json({ error: 'Assignment not found' });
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

    const item = await Assignment.create(req.body);
    res.status(201).json(item);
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

    const ok = await Assignment.remove(req.params.courseId, req.params.studentId, req.params.semesterId);
    if (!ok) return res.status(404).json({ error: 'Assignment not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
