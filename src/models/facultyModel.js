const db = require('../db');

const Faculty = {
  async findAll() {
    const [rows] = await db.query('SELECT falcuty_Id, falcuty_name FROM Faculties');
    return rows;
  },

  async findById(id) {
    const [rows] = await db.query('SELECT falcuty_Id, falcuty_name FROM Faculties WHERE falcuty_Id = ?', [id]);
    return rows[0];
  },

  async create({ falcuty_Id, falcuty_name }) {
    const [result] = await db.query('INSERT INTO Faculties (falcuty_Id, falcuty_name) VALUES (?, ?)', [falcuty_Id, falcuty_name]);
    return result.insertId;
  },

  async update(id, { falcuty_name }) {
    const [result] = await db.query('UPDATE Faculties SET falcuty_name = ? WHERE falcuty_Id = ?', [falcuty_name, id]);
    return result.affectedRows > 0;
  },

  async remove(id) {
    const [result] = await db.query('DELETE FROM Faculties WHERE falcuty_Id = ?', [id]);
    return result.affectedRows > 0;
  }
};

module.exports = Faculty;
