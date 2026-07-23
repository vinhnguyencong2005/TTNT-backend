const db = require('../db');

const StudentQuestionResponse = {
  async findAll() {
    const [rows] = await db.query(
      'SELECT response_id, entry_id, question_id, student_answer, achieved_score FROM Student_Question_Response ORDER BY response_id'
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await db.query(
      'SELECT response_id, entry_id, question_id, student_answer, achieved_score FROM Student_Question_Response WHERE response_id = ?',
      [id]
    );
    return rows[0] || null;
  },

  // Lấy tất cả responses theo entry_id (một lần làm quiz)
  async findByEntryId(entryId) {
    const [rows] = await db.query(
      'SELECT response_id, entry_id, question_id, student_answer, achieved_score FROM Student_Question_Response WHERE entry_id = ? ORDER BY question_id',
      [entryId]
    );
    return rows;
  },

  async create({ entry_id, question_id, student_answer, achieved_score }) {
    const [result] = await db.query(
      'INSERT INTO Student_Question_Response (entry_id, question_id, student_answer, achieved_score) VALUES (?, ?, ?, ?)',
      [entry_id, question_id, student_answer || null, achieved_score != null ? achieved_score : null]
    );
    return result.insertId;
  },

  // Tạo nhiều responses cùng lúc (dùng khi nộp bài)
  async createBulk(responses) {
    if (!responses || responses.length === 0) return [];
    const values = responses.map(r => [r.entry_id, r.question_id, r.student_answer || null, r.achieved_score != null ? r.achieved_score : null]);
    const [result] = await db.query(
      'INSERT INTO Student_Question_Response (entry_id, question_id, student_answer, achieved_score) VALUES ?',
      [values]
    );
    return result;
  },

  async update(id, { entry_id, question_id, student_answer, achieved_score }) {
    const [result] = await db.query(
      'UPDATE Student_Question_Response SET entry_id = ?, question_id = ?, student_answer = ?, achieved_score = ? WHERE response_id = ?',
      [entry_id, question_id, student_answer || null, achieved_score != null ? achieved_score : null, id]
    );
    return result.affectedRows > 0;
  },

  async remove(id) {
    const [result] = await db.query('DELETE FROM Student_Question_Response WHERE response_id = ?', [id]);
    return result.affectedRows > 0;
  },

  // Xóa tất cả responses của một entry (dùng khi xóa entry)
  async removeByEntryId(entryId) {
    const [result] = await db.query('DELETE FROM Student_Question_Response WHERE entry_id = ?', [entryId]);
    return result.affectedRows;
  },

  async updateScore(responseId, score) {
    const [result] = await db.query(
      'UPDATE Student_Question_Response SET achieved_score = ? WHERE response_id = ?',
      [score, responseId]
    );
    return result.affectedRows > 0;
  }
};

module.exports = StudentQuestionResponse;
