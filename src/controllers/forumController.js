const Forum = require('../models/forumModel');

exports.getAll = async (req, res, next) => {
  try {
    const items = await Forum.findAll();
    res.json(items);
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const item = await Forum.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Forum not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const id = await Forum.create(req.body);
    res.status(201).json({ id });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const ok = await Forum.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Forum not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const ok = await Forum.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Forum not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
