const SupportTicket = require('../models/supportTicketModel');

const getUser = (req) => req.user || {};

// GET /support-tickets/my — Giảng viên xem danh sách phiếu của chính mình (role 2)
exports.getMyTickets = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!user.user_id) return res.status(401).json({ error: 'Unauthorized' });
    if (String(user.role) !== '2' && String(user.role) !== '3') {
      return res.status(403).json({ error: 'Chỉ giảng viên mới có phiếu yêu cầu.' });
    }

    const tickets = await SupportTicket.findByTeacherId(user.user_id);
    res.json(tickets);
  } catch (err) {
    next(err);
  }
};

// GET /support-tickets — Admin xem tất cả phiếu yêu cầu (role 3)
exports.getAll = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!user.user_id) return res.status(401).json({ error: 'Unauthorized' });
    if (String(user.role) !== '3') {
      return res.status(403).json({ error: 'Chỉ Admin mới được xem tất cả phiếu yêu cầu.' });
    }

    const { status } = req.query;
    const limit = Math.min(Number(req.query.limit) || 100, 200);
    const offset = Number(req.query.offset) || 0;

    const tickets = await SupportTicket.findAll({ status, limit, offset });
    res.json(tickets);
  } catch (err) {
    next(err);
  }
};

// GET /support-tickets/:id — Xem chi tiết 1 phiếu (owner hoặc admin)
exports.getOne = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!user.user_id) return res.status(401).json({ error: 'Unauthorized' });

    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Phiếu yêu cầu không tồn tại.' });

    // Giảng viên chỉ được xem phiếu của mình
    if (String(user.role) === '2' && ticket.teacher_id !== user.user_id) {
      return res.status(403).json({ error: 'Không có quyền xem phiếu này.' });
    }

    res.json(ticket);
  } catch (err) {
    next(err);
  }
};

// POST /support-tickets — Giảng viên tạo phiếu yêu cầu mới (role 2)
exports.create = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!user.user_id) return res.status(401).json({ error: 'Unauthorized' });
    if (String(user.role) !== '2') {
      return res.status(403).json({ error: 'Chỉ giảng viên mới được gửi phiếu yêu cầu.' });
    }

    const { ticket_type, content } = req.body;
    if (!ticket_type || !content) {
      return res.status(400).json({ error: 'ticket_type và content là bắt buộc.' });
    }

    if (!SupportTicket.VALID_TYPES.includes(ticket_type)) {
      return res.status(400).json({
        error: 'Loại yêu cầu không hợp lệ.',
        valid_types: SupportTicket.VALID_TYPES
      });
    }

    const id = await SupportTicket.create({
      teacher_id: user.user_id,
      ticket_type: ticket_type.trim(),
      content: content.trim()
    });

    res.status(201).json({
      ticket_id: id,
      message: 'Gửi phiếu yêu cầu thành công. Admin sẽ xem xét và phản hồi sớm.'
    });
  } catch (err) {
    next(err);
  }
};

// PUT /support-tickets/:id/status — Admin cập nhật trạng thái phiếu (role 3)
exports.updateStatus = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!user.user_id) return res.status(401).json({ error: 'Unauthorized' });
    if (String(user.role) !== '3') {
      return res.status(403).json({ error: 'Chỉ Admin mới được cập nhật trạng thái phiếu.' });
    }

    const { status, admin_note } = req.body;
    const VALID_STATUS = ['Chờ xử lý', 'Đang xử lý', 'Đã xử lý', 'Từ chối'];
    if (!status || !VALID_STATUS.includes(status)) {
      return res.status(400).json({ error: 'Trạng thái không hợp lệ.', valid_status: VALID_STATUS });
    }

    const ok = await SupportTicket.updateStatus(req.params.id, { status, admin_note });
    if (!ok) return res.status(404).json({ error: 'Phiếu yêu cầu không tồn tại.' });

    res.json({ success: true, message: 'Cập nhật trạng thái thành công.' });
  } catch (err) {
    next(err);
  }
};

// GET /support-tickets/ticket-types — Lấy danh sách loại yêu cầu hợp lệ
exports.getTicketTypes = async (req, res) => {
  res.json({ ticket_types: SupportTicket.VALID_TYPES });
};
