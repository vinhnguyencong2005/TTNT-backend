const db = require('../db');

const Grade = {
  async findAll() {
    const [rows] = await db.query('SELECT class_id, student_id, quiz_grade, assignment_grade, midterm_grade, final_grade, total_grade, percentage_1, percentage_2, percentage_3, percentage_4, note FROM Grades');
    return rows;
  },

  async findByComposite(classId, studentId) {
    const [rows] = await db.query('SELECT class_id, student_id, quiz_grade, assignment_grade, midterm_grade, final_grade, total_grade, percentage_1, percentage_2, percentage_3, percentage_4, note FROM Grades WHERE class_id = ? AND student_id = ?', [classId, studentId]);
    return rows[0];
  },

  async create({ class_id, student_id, quiz_grade, assignment_grade, midterm_grade, final_grade, total_grade, percentage_1, percentage_2, percentage_3, percentage_4, note }) {
    const [result] = await db.query('INSERT INTO Grades (class_id, student_id, quiz_grade, assignment_grade, midterm_grade, final_grade, total_grade, percentage_1, percentage_2, percentage_3, percentage_4, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [class_id, student_id, quiz_grade || null, assignment_grade || null, midterm_grade || null, final_grade || null, total_grade || null, percentage_1 || null, percentage_2 || null, percentage_3 || null, percentage_4 || null, note || null]);
    return { class_id, student_id };
  },

  async update(classId, studentId, payload) {
    const [result] = await db.query('UPDATE Grades SET quiz_grade = ?, assignment_grade = ?, midterm_grade = ?, final_grade = ?, total_grade = ?, percentage_1 = ?, percentage_2 = ?, percentage_3 = ?, percentage_4 = ?, note = ? WHERE class_id = ? AND student_id = ?', [payload.quiz_grade || null, payload.assignment_grade || null, payload.midterm_grade || null, payload.final_grade || null, payload.total_grade || null, payload.percentage_1 || null, payload.percentage_2 || null, payload.percentage_3 || null, payload.percentage_4 || null, payload.note || null, classId, studentId]);
    return result.affectedRows > 0;
  },

  async remove(classId, studentId) {
    const [result] = await db.query('DELETE FROM Grades WHERE class_id = ? AND student_id = ?', [classId, studentId]);
    return result.affectedRows > 0;
  },

  async findByUserAndClass(classId, studentId) {
    const [rows] = await db.query(
      `SELECT g.class_id, g.student_id,
              g.quiz_grade, g.assignment_grade, g.midterm_grade, g.final_grade, g.total_grade,
              g.percentage_1, g.percentage_2, g.percentage_3, g.percentage_4, g.note,
              c.class_code, co.course_name, co.course_code, co.credit
       FROM Grades g
       LEFT JOIN Classes c ON g.class_id = c.class_id
       LEFT JOIN Courses co ON c.course_id = co.course_id
       WHERE g.class_id = ? AND g.student_id = ?`,
      [classId, studentId]
    );
    return rows[0];
  },

  async findByClassId(classId) {
    const [rows] = await db.query(
      `SELECT u.user_id as student_id, u.user_name,
              g.class_id, g.quiz_grade, g.assignment_grade, g.midterm_grade, g.final_grade, g.total_grade,
              g.percentage_1, g.percentage_2, g.percentage_3, g.percentage_4, g.note
       FROM Student_in_class sic
       JOIN Users u ON sic.student_id = u.user_id
       LEFT JOIN Grades g ON sic.class_id = g.class_id AND sic.student_id = g.student_id
       WHERE sic.class_id = ?
       ORDER BY u.user_id ASC`,
      [classId]
    );
    return rows;
  },

  async upsertGrade(classId, studentId, payload) {
    const existing = await this.findByComposite(classId, studentId);
    if (existing) {
      await db.query(
        `UPDATE Grades 
         SET quiz_grade = ?, assignment_grade = ?, midterm_grade = ?, final_grade = ?, total_grade = ?,
             percentage_1 = ?, percentage_2 = ?, percentage_3 = ?, percentage_4 = ?, note = ?
         WHERE class_id = ? AND student_id = ?`,
        [
          payload.quiz_grade !== undefined ? payload.quiz_grade : existing.quiz_grade,
          payload.assignment_grade !== undefined ? payload.assignment_grade : existing.assignment_grade,
          payload.midterm_grade !== undefined ? payload.midterm_grade : existing.midterm_grade,
          payload.final_grade !== undefined ? payload.final_grade : existing.final_grade,
          payload.total_grade !== undefined ? payload.total_grade : existing.total_grade,
          payload.percentage_1 !== undefined ? payload.percentage_1 : existing.percentage_1,
          payload.percentage_2 !== undefined ? payload.percentage_2 : existing.percentage_2,
          payload.percentage_3 !== undefined ? payload.percentage_3 : existing.percentage_3,
          payload.percentage_4 !== undefined ? payload.percentage_4 : existing.percentage_4,
          payload.note !== undefined ? payload.note : existing.note,
          classId,
          studentId
        ]
      );
    } else {
      await db.query(
        `INSERT INTO Grades (class_id, student_id, quiz_grade, assignment_grade, midterm_grade, final_grade, total_grade, percentage_1, percentage_2, percentage_3, percentage_4, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          classId,
          studentId,
          payload.quiz_grade ?? null,
          payload.assignment_grade ?? null,
          payload.midterm_grade ?? null,
          payload.final_grade ?? null,
          payload.total_grade ?? null,
          payload.percentage_1 ?? 10,
          payload.percentage_2 ?? 20,
          payload.percentage_3 ?? 30,
          payload.percentage_4 ?? 40,
          payload.note ?? null
        ]
      );
    }
    return true;
  }
};

module.exports = Grade;
