const bcrypt = require('bcrypt');
const db = require('../db');

const User = {
  async findAll() {
    const [rows] = await db.query(
      'SELECT user_id, falcuty_id, user_name, role, avatar, address, phone_num, gender FROM Users'
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await db.query(
      `SELECT u.user_id, u.falcuty_id, u.user_name, u.first_name, u.last_name, u.email,
              u.date_of_birth, u.class_name, u.enrollment_year, u.major, u.education_level,
              u.status, u.role, u.avatar, u.address, u.phone_num, u.gender,
              f.falcuty_name AS faculty_name
       FROM Users u
       LEFT JOIN Faculties f ON u.falcuty_id = f.falcuty_Id
       WHERE u.user_id = ?`,
      [id]
    );
    return rows[0];
  },

  async findByUsername(user_name) {
    const [rows] = await db.query(
      `SELECT u.user_id, u.falcuty_id, u.user_name, u.first_name, u.last_name, u.email,
              u.date_of_birth, u.class_name, u.enrollment_year, u.major, u.education_level,
              u.status, u.password, u.role, u.avatar, u.address, u.phone_num, u.gender,
              f.falcuty_name AS faculty_name
       FROM Users u
       LEFT JOIN Faculties f ON u.falcuty_id = f.falcuty_Id
       WHERE u.user_name = ? LIMIT 1`,
      [user_name]
    );
    return rows[0];
  },

  async findClassesByUserId(userId) {
    const [rows] = await db.queryCached(
      `SELECT DISTINCT c.class_id, c.class_code, c.course_id, c.owner_id, c.semester_id, c.max_student, c.current_student, c.is_grades_published, c.is_finalized,
              co.course_code, co.course_name, co.credit,
              s.semester_name,
              f.falcuty_name AS faculty_name
       FROM Classes c
       LEFT JOIN Courses co ON c.course_id = co.course_id
       LEFT JOIN Semesters s ON c.semester_id = s.semester_id
       LEFT JOIN Users u ON c.owner_id = u.user_id
       LEFT JOIN Faculties f ON u.falcuty_id = f.falcuty_Id
       LEFT JOIN Student_in_class sc ON c.class_id = sc.class_id
       WHERE c.owner_id = ? OR sc.student_id = ?`,
      [userId, userId]
    );
    return rows;
  },

  async create({ user_id, falcuty_id, user_name, password, role, avatar, address, phone_num, gender }) {
    const [existing] = await db.query('SELECT user_id FROM Users WHERE user_name = ? LIMIT 1', [user_name]);
    if (existing.length > 0) {
      const error = new Error('Username already exists');
      error.statusCode = 409;
      throw error;
    }

    const hashedPassword = password ? await bcrypt.hash(password, 10) : null;
    const [result] = await db.query(
      'INSERT INTO Users (user_id, falcuty_id, user_name, password, role, avatar, address, phone_num, gender) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [user_id, falcuty_id || null, user_name, hashedPassword, role || '1', avatar || null, address || null, phone_num || null, gender || null]
    );
    return result.insertId;
  },

  async update(id, { falcuty_id, user_name, password, role, avatar, address, phone_num, gender }) {
    if (user_name) {
      const [existing] = await db.query('SELECT user_id FROM Users WHERE user_name = ? AND user_id != ? LIMIT 1', [user_name, id]);
      if (existing.length > 0) {
        const error = new Error('Username already exists');
        error.statusCode = 409;
        throw error;
      }
    }

    let query = 'UPDATE Users SET falcuty_id = ?, user_name = ?, role = ?, avatar = ?, address = ?, phone_num = ?, gender = ? WHERE user_id = ?';
    let values = [falcuty_id || null, user_name, role || '1', avatar || null, address || null, phone_num || null, gender || null, id];

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      query = 'UPDATE Users SET falcuty_id = ?, user_name = ?, password = ?, role = ?, avatar = ?, address = ?, phone_num = ?, gender = ? WHERE user_id = ?';
      values = [falcuty_id || null, user_name, hashedPassword, role || '1', avatar || null, address || null, phone_num || null, gender || null, id];
    }

    const [result] = await db.query(query, values);
    return result.affectedRows > 0;
  },

  async remove(id) {
    const [result] = await db.query('DELETE FROM Users WHERE user_id = ?', [id]);
    return result.affectedRows > 0;
  },

  async findNamesByIds(ids) {
    if (!ids || ids.length === 0) return {};
    // Ensure all elements are numbers
    const cleanIds = ids.map(id => Number(id)).filter(id => !isNaN(id));
    if (cleanIds.length === 0) return {};
    const [rows] = await db.query(
      `SELECT user_id, user_name, role, avatar FROM Users WHERE user_id IN (${cleanIds.map(() => '?').join(',')})`,
      cleanIds
    );
    const map = {};
    rows.forEach(r => {
      map[r.user_id] = r;
    });
    return map;
  }
};

module.exports = User;

