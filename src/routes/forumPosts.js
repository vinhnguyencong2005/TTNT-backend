const express = require('express');
const router = express.Router();
const controller = require('../controllers/forumPostController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, controller.getAll);
router.get('/forum/:forumId', authMiddleware, controller.getByForumId);
router.get('/:id', authMiddleware, controller.getById);
router.get('/:id/details', authMiddleware, controller.getDetails);
router.post('/', authMiddleware, controller.create);
router.post('/:id/responses', authMiddleware, controller.createResponse);
router.put('/:id', authMiddleware, controller.update);
router.delete('/:id', authMiddleware, controller.remove);
router.delete('/:id/responses/:responseId', authMiddleware, controller.deleteResponse);


module.exports = router;
