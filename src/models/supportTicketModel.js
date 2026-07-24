const db = require('../db');

// Các loại yêu cầu hợp lệ
const VALID_TICKET_TYPES = [
  'Hỗ trợ kỹ thuật',
  'Đề nghị cấp tài nguyên',
  'Phản hồi về lịch dạy',
  'Yêu cầu chỉnh sửa điểm',
  'Báo cáo sự cố lớp học',
  'Khác'
];

const SupportTicket = {
  VALID_TYPES: VALID_TICKET_TYPES,

  /**
   * GET tất cả phiếu yêu cầu của giảng viên đang đăng nhập
   * Role: Giảng viên (2) xem của chính mình, Admin (3) xem tất cả
   */
  async findByTeacherId(teacherId) {
    const [rows] = await db.query(
      `SELECT t.ticket_id, t.teacher_id, t.ticket_type, t.content,
              t.status, t.admin_note, t.created_at, t.updated_at,
              CONCAT(u.last_name, ' ', u.first_name) AS teacher_name,
              u.email AS teacher_email
       FROM SupportTickets t
       LEFT JOIN Users u ON t.teacher_id = u.user_id
       WHERE t.teacher_id = ?
       ORDER BY t.created_at DESC`,
      [teacherId]
    );
    return rows;
  },

  /**
   * GET tất cả phiếu yêu cầu (Admin xem)
   */
  async findAll({ status, limit = 100, offset = 0 } = {}) {
    let sql = `
      SELECT t.ticket_id, t.teacher_id, t.ticket_type, t.content,
             t.status, t.admin_note, t.created_at, t.updated_at,
             CONCAT(u.last_name, ' ', u.first_name) AS teacher_name,
             u.email AS teacher_email
      FROM SupportTickets t
      LEFT JOIN Users u ON t.teacher_id = u.user_id
    `;
    const params = [];
    if (status) {
      sql += ' WHERE t.status = ?';
      params.push(status);
    }
    sql += ' ORDER BY t.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const [rows] = await db.query(sql, params);
    return rows;
  },

  /**
   * GET single ticket by id
   */
  async findById(ticketId) {
    const [rows] = await db.query(
      `SELECT t.ticket_id, t.teacher_id, t.ticket_type, t.content,
              t.status, t.admin_note, t.created_at, t.updated_at,
              CONCAT(u.last_name, ' ', u.first_name) AS teacher_name,
              u.email AS teacher_email
       FROM SupportTickets t
       LEFT JOIN Users u ON t.teacher_id = u.user_id
       WHERE t.ticket_id = ?`,
      [ticketId]
    );
    return rows[0] || null;
  },

  /**
   * POST tạo phiếu yêu cầu mới
   * Role: Giảng viên (2)
   */
  async create({ teacher_id, ticket_type, content }) {
    const [result] = await db.query(
      `INSERT INTO SupportTickets (teacher_id, ticket_type, content, status, created_at, updated_at)
       VALUES (?, ?, ?, 'Chờ xử lý', NOW(), NOW())`,
      [teacher_id, ticket_type, content]
    );
    return result.insertId;
  },

  /**
   * PUT cập nhật trạng thái phiếu (Admin)
   */
  async updateStatus(ticketId, { status, admin_note }) {
    const [result] = await db.query(
      `UPDATE SupportTickets
       SET status = ?, admin_note = ?, updated_at = NOW()
       WHERE ticket_id = ?`,
      [status, admin_note || null, ticketId]
    );
    return result.affectedRows > 0;
  }
};

module.exports = SupportTicket;
