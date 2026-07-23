const db = require('../db');

const QuizEntry = {
  async findAll() {
    const [rows] = await db.query('SELECT entry_id, quiz_id, student_id, time_limit, entry_start_time, entry_score FROM Quiz_Entry ORDER BY entry_start_time DESC');
    return rows;
  },

  async findById(id) {
    const [rows] = await db.query(
      'SELECT entry_id, quiz_id, student_id, time_limit, entry_start_time, entry_score FROM Quiz_Entry WHERE entry_id = ?',
      [id]
    );
    return rows[0] || null;
  },

  // Lấy tất cả entries của một sinh viên
  async findByStudentId(studentId) {
    const [rows] = await db.query(
      'SELECT entry_id, quiz_id, student_id, time_limit, entry_start_time, entry_score FROM Quiz_Entry WHERE student_id = ? ORDER BY entry_start_time DESC',
      [studentId]
    );
    return rows;
  },

  // Lấy tất cả entries của một quiz
  async findByQuizId(quizId) {
    const [rows] = await db.query(
      'SELECT entry_id, quiz_id, student_id, time_limit, entry_start_time, entry_score FROM Quiz_Entry WHERE quiz_id = ? ORDER BY entry_start_time DESC',
      [quizId]
    );
    return rows;
  },

  // Đếm số lần sinh viên đã làm một quiz
  async countByStudentAndQuiz(studentId, quizId) {
    const [rows] = await db.query(
      'SELECT COUNT(*) as cnt FROM Quiz_Entry WHERE student_id = ? AND quiz_id = ?',
      [studentId, quizId]
    );
    return rows[0]?.cnt || 0;
  },

  async create({ quiz_id, student_id, time_limit, entry_start_time, entry_score }) {
    const [result] = await db.query(
      'INSERT INTO Quiz_Entry (quiz_id, student_id, time_limit, entry_start_time, entry_score) VALUES (?, ?, ?, ?, ?)',
      [quiz_id, student_id, time_limit, entry_start_time || new Date(), entry_score || null]
    );
    return result.insertId;
  },

  async update(id, { quiz_id, student_id, time_limit, entry_start_time, entry_score }) {
    const [result] = await db.query(
      'UPDATE Quiz_Entry SET quiz_id = ?, student_id = ?, time_limit = ?, entry_start_time = ?, entry_score = ? WHERE entry_id = ?',
      [quiz_id, student_id, time_limit, entry_start_time, entry_score || null, id]
    );
    return result.affectedRows > 0;
  },

  // Cập nhật điểm khi submit (chỉ update entry_score)
  async updateScore(id, score) {
    const [result] = await db.query(
      'UPDATE Quiz_Entry SET entry_score = ? WHERE entry_id = ?',
      [score, id]
    );
    return result.affectedRows > 0;
  },

  async remove(id) {
    const [result] = await db.query('DELETE FROM Quiz_Entry WHERE entry_id = ?', [id]);
    return result.affectedRows > 0;
  }
};

module.exports = QuizEntry;
