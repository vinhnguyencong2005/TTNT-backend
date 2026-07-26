const express = require('express');
const router = express.Router();
const controller = require('../controllers/classController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, controller.getAll);
router.post('/enroll', authMiddleware, controller.enroll); // POST /classes/enroll
router.post('/unenroll', authMiddleware, controller.unenroll); // POST /classes/unenroll
router.put('/:id/finalize', authMiddleware, controller.finalizeGrades); // PUT /classes/:id/finalize
router.patch('/:id/finalize', authMiddleware, controller.finalizeGrades); // PATCH /classes/:id/finalize
router.put('/:id/publish-grades', authMiddleware, controller.updatePublishGrades); // PUT /classes/:id/publish-grades
router.patch('/:id/publish-grades', authMiddleware, controller.updatePublishGrades); // PATCH /classes/:id/publish-grades
router.post('/:id/admin-enroll', authMiddleware, controller.adminEnrollStudent); // POST /classes/:id/admin-enroll
router.post('/:id/admin-unenroll', authMiddleware, controller.adminUnenrollStudent); // POST /classes/:id/admin-unenroll
router.get('/view/:id', authMiddleware, controller.view); // Get all the chapters, forums, quizzes and posts of a class
router.post('/', authMiddleware, controller.create);
router.get('/:id', authMiddleware, controller.getById);
router.put('/:id', authMiddleware, controller.update);
router.delete('/:id', authMiddleware, controller.remove);

module.exports = router;
