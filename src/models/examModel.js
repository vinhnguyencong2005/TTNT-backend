const db = require('../db');

const Exam = {
  async findByStudentId(studentId, semesterId = null) {
    let sql = `
      SELECT e.exam_id, e.student_id, e.semester_id, e.course_code, e.class_code,
             e.exam_date, e.exam_type, e.location, e.room_name, e.day_of_week,
             e.start_time, e.duration,
             c.course_name
      FROM Exams e
      LEFT JOIN Courses c ON e.course_code = c.course_code
      WHERE e.student_id = ?
    `;
    const params = [studentId];

    if (semesterId) {
      sql += ' AND e.semester_id = ?';
      params.push(semesterId);
    }

    sql += ' ORDER BY e.exam_date ASC, e.start_time ASC';

    const [rows] = await db.query(sql, params);
    return rows;
  }
};

module.exports = Exam;
