const express = require('express');
const router = express.Router();
const controller = require('../controllers/gradeController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, controller.getAll);
router.get('/class/:classId/all', authMiddleware, controller.getClassGrades);
router.get('/:classId/view', authMiddleware, controller.getGrades);
router.post('/batch', authMiddleware, controller.saveBatchGrades);
router.post('/', authMiddleware, controller.create);
router.put('/:classId/:studentId', authMiddleware, controller.update);
router.delete('/:classId/:studentId', authMiddleware, controller.remove);

module.exports = router;
