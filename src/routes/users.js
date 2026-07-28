const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, userController.getAll);  // For admin get all users
router.get('/profile', authMiddleware, userController.getProfile);  // For user get their own profile
router.get('/classes', authMiddleware, userController.getClassesByUserId); // For user get their own classes
router.get('/deadlines', authMiddleware, userController.getDeadlines); // For user get quiz deadlines
router.get('/exams', authMiddleware, userController.getExams); // GET /users/exams?semester=semester_id
router.get('/requests', authMiddleware, userController.getRequests); // GET /users/requests
router.post('/requests', authMiddleware, userController.createRequest); // POST /users/requests
router.delete('/requests/:id', authMiddleware, userController.deleteRequest); // DELETE /users/requests/:id
router.get('/:id', authMiddleware, userController.getById);  // For admin get user by id
router.post('/', userController.create);
router.put('/:id', authMiddleware, userController.update);
router.delete('/:id', authMiddleware, userController.remove);

module.exports = router;
