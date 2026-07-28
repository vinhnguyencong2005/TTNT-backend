const StudentRequest = require('../models/requestModel');

const requireAdmin = (req, res) => {
  const user = req.user || {};
  const currentUserId = user.user_id ?? user.sub;
  const userRole = String(user.role ?? '').toLowerCase();

  if (!currentUserId) {
    res.status(401).json({ error: 'Unauthorized' });
    return false;
  }

  if (userRole !== '3' && userRole !== 'admin') {
    res.status(403).json({ error: 'Chỉ Admin (Phòng Đào tạo) mới có quyền truy cập.' });
    return false;
  }

  return true;
};

// GET /admin/requests — Lấy danh sách tất cả các đơn đăng ký dịch vụ của sinh viên (lọc theo type và status)
exports.getAllRequests = async (req, res, next) => {
  try {
    if (!requireAdmin(req, res)) return;

    const { type, status } = req.query;
    const requests = await StudentRequest.findAllAdmin({ type, status });
    res.json(requests);
  } catch (err) {
    next(err);
  }
};

// PUT /admin/requests/:id/status — Cho phép Admin cập nhật trạng thái xử lý đơn ('Đang xử lý', 'Đã xử lý', 'Từ chối')
exports.updateRequestStatus = async (req, res, next) => {
  try {
    if (!requireAdmin(req, res)) return;

    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['Đang xử lý', 'Đã chuyển Giảng viên', 'Giảng viên đã rà soát', 'Đã xử lý', 'Từ chối'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        error: `Trạng thái không hợp lệ. Trạng thái phải là một trong: ${validStatuses.join(', ')}`
      });
    }

    const existing = await StudentRequest.findById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy đơn đăng ký dịch vụ này.' });
    }

    const success = await StudentRequest.updateStatus(id, status);
    if (!success) {
      return res.status(500).json({ error: 'Cập nhật trạng thái thất bại.' });
    }

    res.json({
      success: true,
      message: 'Cập nhật trạng thái đơn dịch vụ thành công.',
      request_id: Number(id),
      status
    });
  } catch (err) {
    next(err);
  }
};
