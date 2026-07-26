const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

// GET /admin/requests — Lấy danh sách đơn đăng ký dịch vụ của sinh viên (hỗ trợ ?type= & ?status=)
router.get('/requests', adminController.getAllRequests);

// PUT /admin/requests/:id/status — Cập nhật trạng thái xử lý đơn ('Đang xử lý', 'Đã xử lý', 'Từ chối')
router.put('/requests/:id/status', adminController.updateRequestStatus);

module.exports = router;
