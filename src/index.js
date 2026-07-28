const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config();   // Must be before db require — cacheService.js reads env vars at load time
const { rateLimit } = require('express-rate-limit');
const db = require('./db');
const runMigration = require('./config/migrate');

const app = express();
app.set('trust proxy', 1);
const corsOrigin = process.env.CORS_ORIGIN
  ? (process.env.CORS_ORIGIN.includes(',') ? process.env.CORS_ORIGIN.split(',').map(s => s.trim()) : process.env.CORS_ORIGIN)
  : '*';

app.use(cors({
  origin: corsOrigin,
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Serve static uploads directory for local file storage fallback
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Rate Limiting - chống brute-force & DDoS

// Giới hạn NGHIÊM NGẶT cho các route xác thực (login/logout)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // cửa sổ 15 phút
  max: 10,                  // tối đa 10 lần thử mỗi 15 phút
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau 15 phút.' },
  skipSuccessfulRequests: true, // chỉ đếm các request THẤT BẠI
});

// Giới hạn chung cho toàn bộ API
const generalLimiter = rateLimit({
  windowMs: 60 * 1000, // cửa sổ 1 phút
  max: 100,            // tối đa 100 request/phút/IP
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.' },
});

app.use(generalLimiter);

const usersRouter = require('./routes/users');
const authRouter = require('./routes/auth');
const facultiesRouter = require('./routes/faculties');
const semestersRouter = require('./routes/semesters');
const coursesRouter = require('./routes/courses');
const classesRouter = require('./routes/classes');
const assignmentsRouter = require('./routes/assignments');
const schedulesRouter = require('./routes/schedules');
const gradesRouter = require('./routes/grades');
const chaptersRouter = require('./routes/chapters');
const materialsRouter = require('./routes/materials');
const forumsRouter = require('./routes/forums');
const forumPostsRouter = require('./routes/forumPosts');
const quizzesRouter = require('./routes/quizzes');
const questionsRouter = require('./routes/questions');
const questionOptionsRouter = require('./routes/questionOptions');
const quizEntriesRouter = require('./routes/quizEntries');
const studentQuestionResponsesRouter = require('./routes/studentQuestionResponses');
const announcementsRouter = require('./routes/announcements');
const codeExecutionRouter = require('./routes/codeExecution');
const systemAnnouncementsRouter = require('./routes/systemAnnouncements');
const supportTicketsRouter = require('./routes/supportTickets');
const systemResourcesRouter = require('./routes/systemResources');
const adminRouter = require('./routes/admin');
const teacherRouter = require('./routes/teacher');

app.use('/auth', authLimiter, authRouter); // 🔒 Strict rate limit cho login/logout
app.use('/users', usersRouter);
app.use('/admin', adminRouter);
app.use('/teacher', teacherRouter);
app.use('/faculties', facultiesRouter);
app.use('/semesters', semestersRouter);
app.use('/courses', coursesRouter);
app.use('/classes', classesRouter);
app.use('/assignments', assignmentsRouter);
app.use('/schedules', schedulesRouter);
app.use('/grades', gradesRouter);
app.use('/chapters', chaptersRouter);
app.use('/materials', materialsRouter);
app.use('/forums', forumsRouter);
app.use('/forum-posts', forumPostsRouter);
app.use('/quizzes', quizzesRouter);
app.use('/questions', questionsRouter);
app.use('/question-options', questionOptionsRouter);
app.use('/quiz-entries', quizEntriesRouter);
app.use('/student-question-responses', studentQuestionResponsesRouter);
app.use('/announcements', announcementsRouter);
app.use('/system-announcements', systemAnnouncementsRouter);
app.use('/support-tickets', supportTicketsRouter);
app.use('/system-resources', systemResourcesRouter);
app.use('/code', codeExecutionRouter);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/', (req, res) => {
  res.json({
    message: 'API is running',
    status: 'success',
    version: '1.0.0'
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 3000;

async function startServer() {
  // Run MySQL schema migration before starting server
  await runMigration();

  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
    db.ping()
      .then((result) => {
        const tableCount = result.TableNames?.length ?? 0;
        console.log(`DynamoDB connection OK. Tables found: ${tableCount}`);
      })
      .catch((err) => {
        console.error('DynamoDB connection failed:', err.message);
      });
  });
}

startServer();

