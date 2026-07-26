const judge0Service = require('../services/judge0Service');
const Question = require('../models/questionModel');

/**
 * POST /api/code/run - Instant code execution ("Run Code" button)
 * Body: { source_code, language, stdin, expected_output }
 */
exports.runCode = async (req, res, next) => {
  try {
    const { source_code, language, stdin, expected_output } = req.body;

    if (!source_code) {
      return res.status(400).json({ error: 'source_code là bắt buộc.' });
    }

    const result = await judge0Service.executeSubmission({
      source_code,
      language: language || 'cpp',
      stdin: stdin || '',
      expected_output: expected_output || ''
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
};

function combineStudentWithHiddenCode(studentCode = '', hiddenCode = '') {
  if (!hiddenCode || !hiddenCode.trim()) {
    return studentCode;
  }
  if (hiddenCode.includes('{{STUDENT_CODE}}')) {
    return hiddenCode.replace(/\{\{STUDENT_CODE\}\}/g, studentCode);
  }
  return `${studentCode}\n\n${hiddenCode}`;
}

/**
 * POST /api/code/test-question - Test code against a Question's test cases
 * Body: { question_id, source_code, language }
 */
exports.testQuestionCode = async (req, res, next) => {
  try {
    const { question_id, source_code, language } = req.body;

    if (!question_id || !source_code) {
      return res.status(400).json({ error: 'question_id và source_code là bắt buộc.' });
    }

    const question = await Question.findById(question_id);
    if (!question) {
      return res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
    }

    let testCases = question.test_cases || [];
    if (typeof testCases === 'string') {
      try { testCases = JSON.parse(testCases); } catch (_) { testCases = []; }
    }

    const lang = language || question.coding_language || 'cpp';
    const finalCodeToExecute = combineStudentWithHiddenCode(source_code, question.hidden_code);

    if (!Array.isArray(testCases) || testCases.length === 0) {
      // Fallback: If no testcases array is defined, execute code once
      const singleRes = await judge0Service.executeSubmission({
        source_code: finalCodeToExecute,
        language: lang
      });
      return res.json({
        total: 1,
        passedCount: singleRes.passed ? 1 : 0,
        passRate: singleRes.passed ? 100 : 0,
        results: [singleRes]
      });
    }

    const batchResult = await judge0Service.executeBatchTestCases({
      source_code: finalCodeToExecute,
      language: lang,
      test_cases: testCases
    });

    res.json(batchResult);
  } catch (err) {
    next(err);
  }
};
