const express = require('express');
const router = express.Router();
const codeExecutionController = require('../controllers/codeExecutionController');

router.post('/run', codeExecutionController.runCode);
router.post('/test-question', codeExecutionController.testQuestionCode);

module.exports = router;
