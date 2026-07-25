const StudentQuestionResponse = require('../models/studentQuestionResponseModel');
const QuizEntry = require('../models/quizEntryModel');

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

// GET /student-question-responses — Lấy tất cả responses, hoặc lọc theo ?entry_id=
exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    const { entry_id } = req.query;

    // Sinh viên chỉ xem responses của entry của mình
    if (userRole === '1') {
      if (!entry_id) {
        return res.status(400).json({ error: 'Sinh viên phải cung cấp entry_id' });
      }
      // Kiểm tra entry có phải của sinh viên không
      const entry = await QuizEntry.findById(entry_id);
      if (!entry) return res.status(404).json({ error: 'Quiz entry not found' });
      if (String(entry.student_id) !== String(currentUserId)) {
        return res.status(403).json({ error: 'Bạn chỉ có thể xem câu trả lời của mình' });
      }
      const items = await StudentQuestionResponse.findByEntryId(entry_id);
      
      // Nếu lượt thi đã nộp, trả về thêm thông tin câu hỏi và đáp án (tuân thủ show_answers_mode)
      if (entry.entry_score !== null && entry.entry_score !== undefined) {
        const Question = require('../models/questionModel');
        const QuestionOption = require('../models/questionOptionModel');
        const Quiz = require('../models/quizModel');
        const quiz = await Quiz.findById(entry.quiz_id);

        const showAnswersMode = quiz?.show_answers_mode || 'AFTER_DEADLINE';
        const isDeadlinePassed = !quiz?.deadline_time || new Date() >= new Date(quiz.deadline_time);
        const canSeeCorrectAnswers = showAnswersMode === 'ALWAYS' || (showAnswersMode === 'AFTER_DEADLINE' && isDeadlinePassed);

        const questions = await Question.findByQuizId(entry.quiz_id);
        const questionMap = {};
        for (const q of questions) {
          const options = await QuestionOption.findByQuestionId(q.question_id);
          const qData = canSeeCorrectAnswers ? q : {
            ...q,
            correct_answer_indexes: undefined,
            short_answer_key: undefined
          };
          questionMap[q.question_id] = { ...qData, options };
        }
        const enrichedItems = items.map(item => ({
          ...item,
          question: questionMap[item.question_id] || null
        }));
        return res.json(enrichedItems);
      }
      
      return res.json(items);
    }

    // Role 2, 3 có thể xem tất cả hoặc lọc theo entry_id
    let items;
    if (entry_id) {
      items = await StudentQuestionResponse.findByEntryId(entry_id);
      const entry = await QuizEntry.findById(entry_id);
      if (entry && entry.entry_score !== null && entry.entry_score !== undefined) {
        const Question = require('../models/questionModel');
        const QuestionOption = require('../models/questionOptionModel');
        const questions = await Question.findByQuizId(entry.quiz_id);
        const questionMap = {};
        for (const q of questions) {
          const options = await QuestionOption.findByQuestionId(q.question_id);
          questionMap[q.question_id] = { ...q, options };
        }
        items = items.map(item => ({
          ...item,
          question: questionMap[item.question_id] || null
        }));
      }
    } else {
      items = await StudentQuestionResponse.findAll();
    }
    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET /student-question-responses/:id — Lấy 1 response theo ID
exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await StudentQuestionResponse.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Student question response not found' });

    // Sinh viên chỉ xem response trong entry của mình
    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole === '1') {
      const entry = await QuizEntry.findById(item.entry_id);
      if (!entry || String(entry.student_id) !== String(currentUserId)) {
        return res.status(403).json({ error: 'Bạn chỉ có thể xem câu trả lời của mình' });
      }
    }

    res.json(item);
  } catch (err) {
    next(err);
  }
};

// POST /student-question-responses — Tạo 1 response
exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { entry_id, question_id, student_answer } = req.body;
    if (!entry_id || !question_id) {
      return res.status(400).json({ error: 'entry_id và question_id là bắt buộc' });
    }

    // Sinh viên chỉ tạo response trong entry của mình
    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole === '1') {
      const entry = await QuizEntry.findById(entry_id);
      if (!entry) return res.status(404).json({ error: 'Quiz entry not found' });
      if (String(entry.student_id) !== String(currentUserId)) {
        return res.status(403).json({ error: 'Bạn chỉ có thể tạo câu trả lời cho quiz entry của mình' });
      }
      // Không cho phép tạo sau khi đã nộp
      if (entry.entry_score !== null && entry.entry_score !== undefined) {
        return res.status(400).json({ error: 'Quiz entry này đã được nộp' });
      }
    }

    const id = await StudentQuestionResponse.create(req.body);
    res.status(201).json({ response_id: id });
  } catch (err) {
    next(err);
  }
};

// POST /student-question-responses/bulk — Tạo nhiều responses cùng lúc
exports.createBulk = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { entry_id, responses } = req.body;
    if (!entry_id || !responses || !Array.isArray(responses)) {
      return res.status(400).json({ error: 'entry_id và responses (array) là bắt buộc' });
    }

    // Kiểm tra entry
    const entry = await QuizEntry.findById(entry_id);
    if (!entry) return res.status(404).json({ error: 'Quiz entry not found' });

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole === '1' && String(entry.student_id) !== String(currentUserId)) {
      return res.status(403).json({ error: 'Bạn chỉ có thể tạo câu trả lời cho quiz entry của mình' });
    }

    if (entry.entry_score !== null && entry.entry_score !== undefined) {
      return res.status(400).json({ error: 'Quiz entry này đã được nộp' });
    }

    if (responses.length === 0) {
      return res.status(200).json({ success: true, count: 0 });
    }

    // Thêm entry_id vào từng response
    const responsesWithEntryId = responses.map(r => ({
      entry_id,
      question_id: r.question_id,
      student_answer: Array.isArray(r.student_answer)
        ? JSON.stringify(r.student_answer)
        : String(r.student_answer || ''),
      achieved_score: r.achieved_score || null
    }));

    // Xóa responses cũ trước khi lưu mới (tránh trùng lặp khi tự động lưu tiến trình)
    await StudentQuestionResponse.removeByEntryId(entry_id);
    await StudentQuestionResponse.createBulk(responsesWithEntryId);
    res.status(201).json({ success: true, count: responses.length });
  } catch (err) {
    next(err);
  }
};

// PUT /student-question-responses/:id — Cập nhật response
exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const existing = await StudentQuestionResponse.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Student question response not found' });

    // Sinh viên chỉ update response trong entry của mình, và chưa nộp
    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole === '1') {
      const entry = await QuizEntry.findById(existing.entry_id);
      if (!entry || String(entry.student_id) !== String(currentUserId)) {
        return res.status(403).json({ error: 'Bạn chỉ có thể sửa câu trả lời của mình' });
      }
      if (entry.entry_score !== null && entry.entry_score !== undefined) {
        return res.status(400).json({ error: 'Quiz entry này đã được nộp, không thể sửa' });
      }
      // Sinh viên không được tự cập nhật achieved_score
      delete req.body.achieved_score;
    }

    const ok = await StudentQuestionResponse.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Student question response not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// DELETE /student-question-responses/:id — Xóa response (chỉ role 2, 3)
exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can delete responses' });
    }

    const ok = await StudentQuestionResponse.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Student question response not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
