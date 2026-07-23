const jwt = require('jsonwebtoken');

// Crash ngay khi khởi động nếu thiếu JWT_SECRET thay vì dùng giá trị mặc định không an toàn
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('FATAL: Biến môi trường JWT_SECRET là bắt buộc. Hãy set nó trong file .env trước khi chạy server.');
}

// Dùng Map<token, expiryTimestamp> thay vì Set để:
//   - Có thể tự xóa token hết hạn (tránh memory leak)
//   - Biết token bị revoke có còn trong thời hạn không
const revokedTokens = new Map(); // Map<tokenString, expiryTimestampMs>

// Tự động dọn dẹp các token đã hết hạn mỗi 30 phút
const CLEANUP_INTERVAL_MS = 30 * 60 * 1000;
setInterval(() => {
  const now = Date.now();
  for (const [token, expiry] of revokedTokens.entries()) {
    if (now >= expiry) {
      revokedTokens.delete(token);
    }
  }
}, CLEANUP_INTERVAL_MS).unref(); // .unref() để không block process từ thoát

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.split(' ')[1];

  // Kiểm tra token có trong blacklist không (chỉ những token chưa hết hạn)
  if (revokedTokens.has(token) && revokedTokens.get(token) > Date.now()) {
    return res.status(401).json({ error: 'Token revoked' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    req.token = token;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

authMiddleware.revokeToken = (token) => {
  if (token) {
    try {
      // Lấy thời gian hết hạn thật của token để biết khi nào có thể xóa khỏi blacklist
      const decoded = jwt.decode(token);
      const expiryMs = decoded?.exp ? decoded.exp * 1000 : Date.now() + 60 * 60 * 1000; // fallback 1h
      revokedTokens.set(token, expiryMs);
    } catch {
      // Nếu token không decode được, vẫn revoke với TTL mặc định 1 giờ
      revokedTokens.set(token, Date.now() + 60 * 60 * 1000);
    }
  }
};

module.exports = authMiddleware;
