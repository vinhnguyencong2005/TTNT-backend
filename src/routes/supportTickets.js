const express = require('express');
const router = express.Router();
const controller = require('../controllers/supportTicketController');
const authMiddleware = require('../middleware/auth');

// GET /support-tickets/ticket-types — Lấy danh sách loại yêu cầu hợp lệ (cần đặt TRƯỚC :id)
router.get('/ticket-types', authMiddleware, controller.getTicketTypes);

// GET /support-tickets/my — Giảng viên xem phiếu của chính mình (role 2, 3)
router.get('/my', authMiddleware, controller.getMyTickets);

// GET /support-tickets — Admin xem tất cả phiếu (role 3), có thể filter ?status=...
router.get('/', authMiddleware, controller.getAll);

// GET /support-tickets/:id — Xem chi tiết 1 phiếu (owner hoặc admin)
router.get('/:id', authMiddleware, controller.getOne);

// POST /support-tickets — Giảng viên tạo phiếu yêu cầu mới (role 2)
router.post('/', authMiddleware, controller.create);

// PUT /support-tickets/:id/status — Admin cập nhật trạng thái (role 3)
router.put('/:id/status', authMiddleware, controller.updateStatus);

module.exports = router;
