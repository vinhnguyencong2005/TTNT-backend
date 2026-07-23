const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('../models/userModel');

// JWT_SECRET đã được validate bắt buộc trong middleware/auth.js khi khởi động
const JWT_SECRET = process.env.JWT_SECRET;

exports.login = async (req, res, next) => {
  try {
    const { user_name, password } = req.body;

    if (!user_name || !password) {
      return res.status(400).json({ error: 'user_name and password are required' });
    }

    const user = await User.findByUsername(user_name);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      {
        sub: user.user_id,
        user_id: user.user_id,
        user_name: user.user_name,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({
      token,
      user: {
        user_id: user.user_id,
        user_name: user.user_name,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.logout = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      require('../middleware/auth').revokeToken(token);
    }

    res.json({
      message: 'Logged out successfully',
      user: req.user
    });
  } catch (err) {
    res.status(500).json({ error: 'Logout failed' });
  }
};

exports.me = async (req, res) => {
  res.json({ user: req.user });
};
