const db = require('../db');

const SystemAnnouncement = {
  /**
   * GET all system-wide announcements (newest first)
   * Role: All authenticated users (1, 2, 3)
   */
  async findAll({ limit = 50, offset = 0 } = {}) {
    const [rows] = await db.query(
      `SELECT a.announcement_id, a.title, a.content, a.created_at,
              u.user_id AS author_id, CONCAT(u.last_name, ' ', u.first_name) AS author_name
       FROM SystemAnnouncements a
       LEFT JOIN Users u ON a.author_id = u.user_id
       ORDER BY a.created_at DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    return rows;
  },

  /**
   * GET single announcement
   */
  async findById(id) {
    const [rows] = await db.query(
      `SELECT a.announcement_id, a.title, a.content, a.created_at,
              u.user_id AS author_id, CONCAT(u.last_name, ' ', u.first_name) AS author_name
       FROM SystemAnnouncements a
       LEFT JOIN Users u ON a.author_id = u.user_id
       WHERE a.announcement_id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  /**
   * POST create new announcement
   * Role: Admin (3) only
   */
  async create({ title, content, author_id }) {
    const [result] = await db.query(
      `INSERT INTO SystemAnnouncements (title, content, author_id, created_at)
       VALUES (?, ?, ?, NOW())`,
      [title, content, author_id]
    );
    return result.insertId;
  },

  /**
   * DELETE announcement
   * Role: Admin (3) only
   */
  async remove(id) {
    const [result] = await db.query(
      'DELETE FROM SystemAnnouncements WHERE announcement_id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }
};

module.exports = SystemAnnouncement;
