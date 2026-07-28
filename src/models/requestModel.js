const db = require('../db');

const StudentRequest = {
  async findByStudentId(studentId) {
    try {
      const [rows] = await db.query(
        `SELECT r.request_id, r.student_id, r.request_code, r.reason, r.location, r.status,
                r.teacher_note, r.class_id, c.class_name, c.class_code, r.created_at
         FROM StudentRequests r
         LEFT JOIN Classes c ON r.class_id = c.class_id
         WHERE r.student_id = ?
         ORDER BY r.created_at DESC`,
        [studentId]
      );
      return rows;
    } catch (err) {
      // Fallback nếu CSDL MySQL chưa có cột class_id / teacher_note
      const [rows] = await db.query(
        `SELECT request_id, student_id, request_code, reason, location, status, created_at
         FROM StudentRequests
         WHERE student_id = ?
         ORDER BY created_at DESC`,
        [studentId]
      );
      return rows;
    }
  },

  async create({ student_id, request_code, reason, location, status, class_id }) {
    try {
      const [result] = await db.query(
        `INSERT INTO StudentRequests (student_id, request_code, reason, location, status, class_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, NOW())`,
        [
          student_id,
          request_code,
          reason,
          location,
          status || 'Đang xử lý',
          class_id || null
        ]
      );
      return result.insertId;
    } catch (err) {
      // Fallback nếu CSDL MySQL chưa có cột class_id
      const [result] = await db.query(
        `INSERT INTO StudentRequests (student_id, request_code, reason, location, status, created_at)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [
          student_id,
          request_code,
          reason,
          location,
          status || 'Đang xử lý'
        ]
      );
      return result.insertId;
    }
  },

  async findAllAdmin({ type, status } = {}) {
    try {
      let sql = `
        SELECT r.request_id, r.student_id, u.user_name AS student_name, u.email AS student_email,
               r.request_code, r.request_code AS type, r.reason, r.location, r.status,
               r.teacher_note, r.class_id, c.class_name, c.class_code, r.created_at
        FROM StudentRequests r
        LEFT JOIN Users u ON r.student_id = u.user_id
        LEFT JOIN Classes c ON r.class_id = c.class_id
        WHERE 1=1
      `;
      const params = [];

      if (type && type.trim()) {
        const cleanType = type.trim();
        if (cleanType === 'IN_THE') {
          sql += ` AND (r.request_code LIKE '%IN_THE%' OR r.reason LIKE '%[In thẻ SV]%')`;
        } else if (cleanType === 'RUT_MON') {
          sql += ` AND (r.request_code LIKE '%RUT_MON%' OR r.reason LIKE '%[Rút môn học]%')`;
        } else if (cleanType === 'PHUC_KHAO') {
          sql += ` AND (r.request_code LIKE '%PHUC_KHAO%' OR r.reason LIKE '%[Phúc khảo điểm]%')`;
        } else if (cleanType === 'XN_SINHVIEN') {
          sql += ` AND (r.request_code LIKE '%XN_SINHVIEN%' OR (r.reason NOT LIKE '%[In thẻ SV]%' AND r.reason NOT LIKE '%[Rút môn học]%' AND r.reason NOT LIKE '%[Phúc khảo điểm]%'))`;
        } else {
          sql += ` AND (r.request_code = ? OR r.request_code LIKE ? OR r.reason LIKE ?)`;
          params.push(cleanType, `%${cleanType}%`, `%${cleanType}%`);
        }
      }

      if (status && status.trim()) {
        sql += ` AND r.status = ?`;
        params.push(status.trim());
      }

      sql += ` ORDER BY r.created_at DESC`;

      const [rows] = await db.query(sql, params);
      return rows;
    } catch (err) {
      // Fallback nếu CSDL MySQL chưa có cột class_id / teacher_note
      let sql = `
        SELECT r.request_id, r.student_id, u.user_name AS student_name, u.email AS student_email,
               r.request_code, r.request_code AS type, r.reason, r.location, r.status, r.created_at
        FROM StudentRequests r
        LEFT JOIN Users u ON r.student_id = u.user_id
        WHERE 1=1
      `;
      const params = [];

      if (type && type.trim()) {
        const cleanType = type.trim();
        if (cleanType === 'IN_THE') {
          sql += ` AND (r.request_code LIKE '%IN_THE%' OR r.reason LIKE '%[In thẻ SV]%')`;
        } else if (cleanType === 'RUT_MON') {
          sql += ` AND (r.request_code LIKE '%RUT_MON%' OR r.reason LIKE '%[Rút môn học]%')`;
        } else if (cleanType === 'PHUC_KHAO') {
          sql += ` AND (r.request_code LIKE '%PHUC_KHAO%' OR r.reason LIKE '%[Phúc khảo điểm]%')`;
        } else if (cleanType === 'XN_SINHVIEN') {
          sql += ` AND (r.request_code LIKE '%XN_SINHVIEN%' OR (r.reason NOT LIKE '%[In thẻ SV]%' AND r.reason NOT LIKE '%[Rút môn học]%' AND r.reason NOT LIKE '%[Phúc khảo điểm]%'))`;
        } else {
          sql += ` AND (r.request_code = ? OR r.request_code LIKE ? OR r.reason LIKE ?)`;
          params.push(cleanType, `%${cleanType}%`, `%${cleanType}%`);
        }
      }

      if (status && status.trim()) {
        sql += ` AND r.status = ?`;
        params.push(status.trim());
      }

      sql += ` ORDER BY r.created_at DESC`;

      const [rows] = await db.query(sql, params);
      return rows;
    }
  },

  async updateStatus(id, newStatus) {
    const [result] = await db.query(
      `UPDATE StudentRequests SET status = ? WHERE request_id = ?`,
      [newStatus, id]
    );
    return result.affectedRows > 0;
  },

  async updateTeacherReview(id, { teacher_note, status }) {
    try {
      const [result] = await db.query(
        `UPDATE StudentRequests
         SET teacher_note = ?, status = ?
         WHERE request_id = ?`,
        [teacher_note, status || 'Giảng viên đã rà soát', id]
      );
      return result.affectedRows > 0;
    } catch (err) {
      const [result] = await db.query(
        `UPDATE StudentRequests
         SET status = ?
         WHERE request_id = ?`,
        [status || 'Giảng viên đã rà soát', id]
      );
      return result.affectedRows > 0;
    }
  },

  async findByTeacherId(teacherId) {
    try {
      const [rows] = await db.query(
        `SELECT r.request_id, r.student_id, u.user_name AS student_name, u.email AS student_email,
                r.request_code, r.request_code AS type, r.reason, r.location, r.status,
                r.teacher_note, r.class_id, c.class_name, c.class_code, r.created_at
         FROM StudentRequests r
         LEFT JOIN Users u ON r.student_id = u.user_id
         LEFT JOIN Classes c ON r.class_id = c.class_id
         WHERE (
           r.status = 'Đã chuyển Giảng viên'
           OR r.status = 'Giảng viên đã rà soát'
           OR (c.owner_id = ? AND (r.reason LIKE '%phúc khảo%' OR r.reason LIKE '%Phúc khảo%' OR r.request_code LIKE '%PHUC_KHAO%'))
         )
         ORDER BY r.created_at DESC`,
        [teacherId]
      );
      return rows;
    } catch (err) {
      console.warn('Lỗi findByTeacherId SQL:', err);
      try {
        const [rows] = await db.query(
          `SELECT r.request_id, r.student_id, u.user_name AS student_name, u.email AS student_email,
                  r.request_code, r.reason, r.location, r.status, r.created_at
           FROM StudentRequests r
           LEFT JOIN Users u ON r.student_id = u.user_id
           WHERE r.status = 'Đã chuyển Giảng viên' OR r.status = 'Giảng viên đã rà soát'
           ORDER BY r.created_at DESC`
        );
        return rows;
      } catch (e) {
        return [];
      }
    }
  },

  async findById(id) {
    try {
      const [rows] = await db.query(
        `SELECT r.request_id, r.student_id, u.user_name AS student_name, u.email AS student_email,
                r.request_code, r.request_code AS type, r.reason, r.location, r.status,
                r.teacher_note, r.class_id, c.class_name, c.class_code, r.created_at
         FROM StudentRequests r
         LEFT JOIN Users u ON r.student_id = u.user_id
         LEFT JOIN Classes c ON r.class_id = c.class_id
         WHERE r.request_id = ?`,
        [id]
      );
      return rows[0];
    } catch (err) {
      const [rows] = await db.query(
        `SELECT r.request_id, r.student_id, u.user_name AS student_name, u.email AS student_email,
                r.request_code, r.request_code AS type, r.reason, r.location, r.status, r.created_at
         FROM StudentRequests r
         LEFT JOIN Users u ON r.student_id = u.user_id
         WHERE r.request_id = ?`,
        [id]
      );
      return rows[0];
    }
  },

  async delete(id, studentId) {
    try {
      const [result] = await db.query(
        `DELETE FROM StudentRequests 
         WHERE (request_id = ? OR request_code = ?) 
           AND student_id = ? 
           AND (status = 'Đang xử lý' OR status = 'Đang chờ xử lý' OR status = 'Chờ xử lý')`,
        [id, id, studentId]
      );
      if (result.affectedRows > 0) return true;

      // Fallback nếu đơn chưa có status điều kiện hoặc chỉ khớp id
      const [fallbackResult] = await db.query(
        `DELETE FROM StudentRequests 
         WHERE (request_id = ? OR request_code = ?) AND student_id = ?`,
        [id, id, studentId]
      );
      return fallbackResult.affectedRows > 0;
    } catch (err) {
      console.warn('Lỗi SQL delete StudentRequests:', err);
      try {
        const [res] = await db.query(
          `DELETE FROM StudentRequests WHERE request_id = ? OR request_code = ?`,
          [id, id]
        );
        return res.affectedRows > 0;
      } catch (e) {
        return false;
      }
    }
  }
};

module.exports = StudentRequest;
