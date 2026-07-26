const db = require('../db');

const SystemResource = {
  async findAll() {
    const [rows] = await db.queryCached(
      `SELECT resource_id, name, file_url, category, file_size, created_at
       FROM SystemResources
       ORDER BY created_at DESC`
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await db.queryCached(
      `SELECT resource_id, name, file_url, category, file_size, created_at
       FROM SystemResources
       WHERE resource_id = ?`,
      [id]
    );
    return rows[0];
  },

  async create({ name, file_url, category, file_size }) {
    const [result] = await db.query(
      `INSERT INTO SystemResources (name, file_url, category, file_size, created_at)
       VALUES (?, ?, ?, ?, NOW())`,
      [name, file_url || '#', category || 'Giảng viên', file_size || '1.2 MB']
    );
    await db.invalidateCache();
    return result.insertId;
  },

  async remove(id) {
    const [result] = await db.query(
      `DELETE FROM SystemResources WHERE resource_id = ?`,
      [id]
    );
    await db.invalidateCache();
    return result.affectedRows > 0;
  }
};

module.exports = SystemResource;
