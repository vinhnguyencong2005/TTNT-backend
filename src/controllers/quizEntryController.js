const QuizEntry = require('../models/quizEntryModel');
const Quiz = require('../models/quizModel');
const Question = require('../models/questionModel');
const StudentQuestionResponse = require('../models/studentQuestionResponseModel');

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

// GET /quiz-entries — Lấy tất cả entries (chỉ role 2, 3), hoặc lọc theo ?quiz_id=
exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can view all quiz entries' });
    }

    const { quiz_id } = req.query;
    let items;
    if (quiz_id) {
      items = await QuizEntry.findByQuizId(quiz_id);
      items = await Promise.all(items.map(async (e) => {
        const responses = await StudentQuestionResponse.findByEntryId(e.entry_id);
        const hasUngraded = responses.some(r => r.achieved_score === null || r.achieved_score === undefined || String(r.achieved_score) === 'NaN');
        return {
          ...e,
          has_ungraded: hasUngraded
        };
      }));
    } else {
      items = await QuizEntry.findAll();
    }
    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET /quiz-entries/my — Sinh viên xem lịch sử làm quiz của mình
exports.getMyEntries = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { quiz_id } = req.query;
    let items = await QuizEntry.findByStudentId(currentUserId);

    if (quiz_id) {
      items = items.filter(e => String(e.quiz_id) === String(quiz_id));
    }

    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET /quiz-entries/:id — Lấy 1 entry theo ID
exports.getById = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await QuizEntry.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Quiz entry not found' });

    // Sinh viên chỉ xem entry của mình
    const userRole = String(getAuthenticatedUserRole(req));
    const isPrivileged = userRole === '2' || userRole === '3';
    if (!isPrivileged && String(item.student_id) !== String(currentUserId)) {
      return res.status(403).json({ error: 'You can only view your own quiz entries' });
    }

    res.json(item);
  } catch (err) {
    next(err);
  }
};

// POST /quiz-entries — Sinh viên bắt đầu làm quiz (tạo entry mới)
exports.create = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    const { quiz_id, time_limit } = req.body;

    if (!quiz_id) {
      return res.status(400).json({ error: 'quiz_id là bắt buộc' });
    }

    // Kiểm tra quiz tồn tại
    const quiz = await Quiz.findById(quiz_id);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    // Xác định student_id: sinh viên dùng id của mình, giảng viên/admin có thể chỉ định
    let student_id;
    if (userRole === '1') {
      student_id = currentUserId;

      // Kiểm tra số lần đã làm (max_entry)
      if (quiz.max_entry && quiz.max_entry > 0) {
        const count = await QuizEntry.countByStudentAndQuiz(currentUserId, quiz_id);
        if (count >= quiz.max_entry) {
          return res.status(400).json({
            error: `Bạn đã vượt quá số lần làm quiz cho phép (tối đa ${quiz.max_entry} lần)`
          });
        }
      }

      // Kiểm tra thời gian mở quiz
      if (quiz.open_time && new Date() < new Date(quiz.open_time)) {
        return res.status(400).json({ error: 'Quiz chưa mở. Vui lòng thử lại sau.' });
      }
      if (quiz.deadline_time && new Date() > new Date(quiz.deadline_time)) {
        return res.status(400).json({ error: 'Quiz đã hết hạn nộp bài.' });
      }
    } else {
      student_id = req.body.student_id || currentUserId;
    }

    const id = await QuizEntry.create({
      quiz_id,
      student_id,
      time_limit: time_limit || null,
      entry_start_time: new Date(),
      entry_score: null
    });

    res.status(201).json({ entry_id: id });
  } catch (err) {
    next(err);
  }
};

// PUT /quiz-entries/:id — Cập nhật entry (chỉ role 2, 3)
exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can update quiz entries' });
    }

    const ok = await QuizEntry.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Quiz entry not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// POST /quiz-entries/:id/submit — Sinh viên nộp bài quiz
// Body: { responses: [{ question_id, student_answer }] }
exports.submit = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    const { id } = req.params;
    const userRole = req.user?.role ? String(req.user.role) : '1';
    const entry = await QuizEntry.findById(id);
    if (!entry) {
      return res.status(404).json({ error: 'Không tìm thấy lượt làm bài này.' });
    }

    // Kiểm tra thời gian làm bài phía server (Chỉ kiểm tra nếu có giới hạn thời gian > 0)
    const quiz = await Quiz.findById(entry.quiz_id);
    const timeLimitMinutes = Number(entry.time_limit ?? quiz?.time_limit ?? 0);
    const startTimeMs = new Date(entry.entry_start_time).getTime();
    const nowMs = Date.now();
    const gracePeriodMs = 2 * 60 * 1000; // 2 phút gia hạn cho độ trễ mạng khi auto-submit
    if (userRole === '1' && timeLimitMinutes > 0 && nowMs > (startTimeMs + timeLimitMinutes * 60 * 1000 + gracePeriodMs)) {
      return res.status(400).json({ error: 'Thời gian làm bài thi đã quá hạn cho phép.' });
    }

    const incomingResponses = Array.isArray(req.body.responses) ? req.body.responses : [];

    // Lấy tất cả câu hỏi của quiz để tính điểm
    const questions = await Question.findByQuizId(entry.quiz_id);
    const questionMap = {};
    questions.forEach(q => { questionMap[q.question_id] = q; });

    // Tạo mảng responses hoàn chỉnh cho mọi câu hỏi (bổ sung mặc định nếu sinh viên chưa trả lời)
    const responses = [...incomingResponses];
    const respondedQIds = new Set(responses.map(r => String(r.question_id)));
    questions.forEach(q => {
      if (!respondedQIds.has(String(q.question_id))) {
        responses.push({
          question_id: q.question_id,
          student_answer: q.question_type === 'CODE' ? (q.starter_code || q.s3_object_code || '') : ''
        });
      }
    });

    // Tính điểm từng câu và chuẩn bị bulk insert
    const judge0Service = require('../services/judge0Service');
    let totalScore = 0;
    const responsesWithScore = await Promise.all(responses.map(async (r) => {
      const question = questionMap[r.question_id];
      let achieved = 0;

      if (question) {
        const qType = (question.question_type || '').toUpperCase();
        if (qType === 'ESSAY') {
          // Tự luận (ESSAY) chờ giảng viên chấm thủ công
          achieved = null;
        } else if ((qType === 'MULTIPLE_CHOICE' || qType === 'MCQ_SINGLE') && question.correct_answer_indexes) {
          // Parse student answer array/value
          let rawStudent = r.student_answer;
          if (typeof rawStudent === 'string') {
            try { rawStudent = JSON.parse(rawStudent); } catch (_) {}
          }
          const studentArr = (Array.isArray(rawStudent) ? rawStudent : [rawStudent]).map(Number).sort((a, b) => a - b);
          const correctArr = (Array.isArray(question.correct_answer_indexes)
            ? question.correct_answer_indexes
            : [question.correct_answer_indexes]
          ).map(Number).sort((a, b) => a - b);

          if (JSON.stringify(studentArr) === JSON.stringify(correctArr)) {
            achieved = Number(question.question_score || 0);
          }
        } else if (qType === 'SHORT_ANSWER' && question.short_answer_key) {
          // So sánh đáp án tự luận ngắn (case insensitive, trim)
          if (String(r.student_answer || '').trim().toLowerCase() ===
              String(question.short_answer_key || '').trim().toLowerCase()) {
            achieved = Number(question.question_score || 0);
          }
        } else if (qType === 'CODE' && r.student_answer) {
          // Chấm điểm tự động bài tập Lập trình (CODE) qua Judge0 API (Bọc Hidden Code nếu có)
          let testCases = question.test_cases || [];
          if (typeof testCases === 'string') {
            try { testCases = JSON.parse(testCases); } catch (_) { testCases = []; }
          }

          let finalCode = r.student_answer;
          if (question.hidden_code && question.hidden_code.trim()) {
            if (question.hidden_code.includes('{{STUDENT_CODE}}')) {
              finalCode = question.hidden_code.replace(/\{\{STUDENT_CODE\}\}/g, r.student_answer);
            } else {
              finalCode = `${r.student_answer}\n\n${question.hidden_code}`;
            }
          }

          if (Array.isArray(testCases) && testCases.length > 0) {
            try {
              const testResult = await judge0Service.executeBatchTestCases({
                source_code: finalCode,
                language: question.coding_language || 'cpp',
                test_cases: testCases
              });
              const passRatio = testResult.total > 0 ? (testResult.passedCount / testResult.total) : 0;
              achieved = Number((Number(question.question_score || 0) * passRatio).toFixed(2));
              r._test_results = testResult.results;
            } catch (evalErr) {
              console.error('Lỗi chấm tự động bài tập Code:', evalErr);
            }
          } else {
            achieved = Number(question.question_score || 0);
          }
        }
        totalScore += achieved;
      }

      let answerPayload = r.student_answer;
      if (r._test_results) {
        answerPayload = JSON.stringify({
          code: r.student_answer,
          test_results: r._test_results
        });
      } else if (Array.isArray(r.student_answer)) {
        answerPayload = JSON.stringify(r.student_answer);
      } else {
        answerPayload = String(r.student_answer || '');
      }

      return {
        entry_id: entry.entry_id,
        question_id: r.question_id,
        student_answer: answerPayload,
        achieved_score: achieved
      };
    }));

    // Lưu tất cả responses (xóa các response cũ nếu có để tránh trùng lặp)
    await StudentQuestionResponse.removeByEntryId(entry.entry_id);
    await StudentQuestionResponse.createBulk(responsesWithScore);

    // Cập nhật điểm entry
    await QuizEntry.updateScore(entry.entry_id, totalScore);

    res.json({
      success: true,
      entry_id: entry.entry_id,
      total_score: totalScore,
      max_score: questions.reduce((sum, q) => sum + Number(q.question_score || 0), 0),
      answers_count: responses.length
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /quiz-entries/:id — Xóa entry (chỉ role 2, 3)
exports.remove = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Only lecturers and admins can delete quiz entries' });
    }

    const ok = await QuizEntry.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Quiz entry not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// POST /quiz-entries/response/:responseId/grade — Giảng viên chấm thủ công điểm câu tự luận (role 2, 3)
exports.gradeResponse = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '2' && userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ giảng viên và admin mới có quyền chấm điểm thủ công.' });
    }

    const { responseId } = req.params;
    const { score } = req.body;

    if (score == null || isNaN(Number(score))) {
      return res.status(400).json({ error: 'score hợp lệ là bắt buộc.' });
    }

    const response = await StudentQuestionResponse.findById(responseId);
    if (!response) return res.status(404).json({ error: 'Không tìm thấy câu trả lời.' });

    await StudentQuestionResponse.updateScore(responseId, Number(score));

    // Tính lại tổng điểm entry
    const allResponses = await StudentQuestionResponse.findByEntryId(response.entry_id);
    const newTotal = allResponses.reduce((sum, r) => sum + Number(r.achieved_score || 0), 0);
    await QuizEntry.updateScore(response.entry_id, newTotal);

    res.json({ success: true, new_entry_score: newTotal });
  } catch (err) {
    next(err);
  }
};
