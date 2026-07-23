const db = require('../db');

const Course = {
  // Lấy tất cả môn học
  async findAll() {
    const [rows] = await db.query('SELECT course_id, course_code, course_name, credit FROM Courses');
    return rows;
  },

  async findByCode(code) {
    const [rows] = await db.query('SELECT course_id, course_code, course_name, credit FROM Courses WHERE course_code = ?', [code]);
    return rows[0];
  },

  async create({ course_code, course_name, credit }) {
    const [result] = await db.query('INSERT INTO Courses (course_code, course_name, credit) VALUES (?, ?, ?)', [course_code, course_name, credit]);
    return result.insertId;
  },

  async update(id, { course_code, course_name, credit }) {
    const [result] = await db.query('UPDATE Courses SET course_code = ?, course_name = ?, credit = ? WHERE course_id = ?', [course_code, course_name, credit, id]);
    return result.affectedRows > 0;
  },

  async remove(id) {
    const [result] = await db.query('DELETE FROM Courses WHERE course_id = ?', [id]);
    return result.affectedRows > 0;
  }
};

module.exports = Course;
