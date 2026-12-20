const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = (() => {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  return crypto.randomBytes(32).toString('hex');
})();

async function resolveVerifiedUser(token) {
  const decoded = jwt.verify(token, JWT_SECRET);
  if (!decoded?.id) return null;

  const dbUser = await User.findById(decoded.id).select('_id name email role');
  if (!dbUser) return null;

  return {
    id: dbUser._id.toString(),
    name: dbUser.name,
    email: dbUser.email,
    role: dbUser.role || 'user'
  };
}

async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const user = await resolveVerifiedUser(token);
    if (!user) {
      return res.status(401).json({ error: 'Session is no longer valid. Please log in again.' });
    }
    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user?.id) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  return next();
}

async function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const user = await resolveVerifiedUser(token);
      if (user) req.user = user;
    } catch (_err) {
      // Ignore invalid or expired token for optional auth routes
    }
  }
  return next();
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = {
  JWT_SECRET,
  requireAuth,
  requireAdmin,
  optionalAuth,
  asyncHandler
};
