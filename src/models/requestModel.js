const db = require('../db');

const StudentRequest = {
  async findByStudentId(studentId) {
    const [rows] = await db.query(
      `SELECT request_id, student_id, request_code, reason, location, status, created_at
       FROM StudentRequests
       WHERE student_id = ?
       ORDER BY created_at DESC`,
      [studentId]
    );
    return rows;
  },

  async create({ student_id, request_code, reason, location, status }) {
    const [result] = await db.query(
      `INSERT INTO StudentRequests (student_id, request_code, reason, location, status, created_at)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [student_id, request_code, reason, location, status || 'Đang xử lý']
    );
    return result.insertId;
  }
};

module.exports = StudentRequest;
