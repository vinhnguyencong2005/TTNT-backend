const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../services/secretService');

// Dùng Map<token, expiryTimestamp> để quản lý revoked tokens
const revokedTokens = new Map();

// Tự động dọn dẹp các token đã hết hạn mỗi 30 phút
const CLEANUP_INTERVAL_MS = 30 * 60 * 1000;
setInterval(() => {
  const now = Date.now();
  for (const [token, expiry] of revokedTokens.entries()) {
    if (now >= expiry) {
      revokedTokens.delete(token);
    }
  }
}, CLEANUP_INTERVAL_MS).unref();

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.split(' ')[1];

  if (revokedTokens.has(token) && revokedTokens.get(token) > Date.now()) {
    return res.status(401).json({ error: 'Token revoked' });
  }

  try {
    const secret = await getJwtSecret();
    const decoded = jwt.verify(token, secret);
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
      const decoded = jwt.decode(token);
      const expiryMs = decoded?.exp ? decoded.exp * 1000 : Date.now() + 60 * 60 * 1000;
      revokedTokens.set(token, expiryMs);
    } catch {
      revokedTokens.set(token, Date.now() + 60 * 60 * 1000);
    }
  }
};

module.exports = authMiddleware;
