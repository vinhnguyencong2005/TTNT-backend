const express = require('express');
const router = express.Router();
const controller = require('../controllers/assignmentController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, controller.getAll);
router.get('/:courseId/:studentId/:semesterId', authMiddleware, controller.getById);
router.post('/', authMiddleware, controller.create);
router.delete('/:courseId/:studentId/:semesterId', authMiddleware, controller.remove);

module.exports = router;
