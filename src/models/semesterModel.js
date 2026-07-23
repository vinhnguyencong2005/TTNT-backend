const db = require('../db');

const Semester = {
  async findAll() {
    const [rows] = await db.query('SELECT semester_id, semester_name, start_week, end_week, year_max_week, reg_start_date, reg_end_date FROM Semesters');
    return rows;
  },

  async findById(id) {
    const [rows] = await db.query('SELECT semester_id, semester_name, start_week, end_week, year_max_week, reg_start_date, reg_end_date FROM Semesters WHERE semester_id = ?', [id]);
    return rows[0];
  },

  async create({ semester_id, semester_name, start_week, end_week, year_max_week, reg_start_date, reg_end_date }) {
    const [result] = await db.query('INSERT INTO Semesters (semester_id, semester_name, start_week, end_week, year_max_week, reg_start_date, reg_end_date) VALUES (?, ?, ?, ?, ?, ?, ?)', [semester_id, semester_name, start_week, end_week, year_max_week, reg_start_date || null, reg_end_date || null]);
    return result.insertId;
  },

  async update(id, { semester_name, start_week, end_week, year_max_week, reg_start_date, reg_end_date }) {
    const [result] = await db.query('UPDATE Semesters SET semester_name = ?, start_week = ?, end_week = ?, year_max_week = ?, reg_start_date = ?, reg_end_date = ? WHERE semester_id = ?', [semester_name, start_week, end_week, year_max_week, reg_start_date || null, reg_end_date || null, id]);
    return result.affectedRows > 0;
  },

  async remove(id) {
    const [result] = await db.query('DELETE FROM Semesters WHERE semester_id = ?', [id]);
    return result.affectedRows > 0;
  }
};

module.exports = Semester;
