const crypto = require('node:crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const SavedListing = require('../models/SavedListing');
const Booking = require('../models/Booking');
const Listing = require('../models/Listing');
const { JWT_SECRET, requireAuth, asyncHandler } = require('../middleware/auth');

const router = express.Router();

function createToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role || 'user' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function hashResetCode(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

// POST /api/auth/register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (!email || !email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }
    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
      name.trim()
    )}&background=0F5132&color=ffffff&bold=true`;

    const created = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      avatar,
      role: 'user'
    });

    const safeUser = created.toJSON();
    const token = createToken(safeUser);

    return res.status(201).json({
      message: 'Account created successfully',
      token,
      user: safeUser
    });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Email is required.' });
    }
    if (!password) {
      return res.status(400).json({ error: 'Password is required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: 'No account found with this email.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect password. Please try again.' });
    }

    const safeUser = user.toJSON();
    const token = createToken(safeUser);

    return res.json({
      message: 'Logged in successfully',
      token,
      user: safeUser
    });
  })
);

// POST /api/auth/forgot-password
router.post(
  '/forgot-password',
  asyncHandler(async (req, res) => {
    const { email } = req.body;
    if (!email || !email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    const genericMsg = 'If an account exists for that email, a 6-digit reset code has been generated.';
    if (!user) {
      return res.json({ message: genericMsg });
    }

    const code = String(crypto.randomInt(100000, 999999));
    user.reset_code_hash = hashResetCode(code);
    user.reset_code_expires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const payload = { message: genericMsg };
    if (process.env.NODE_ENV !== 'production') {
      payload.devResetCode = code;
    }
    return res.json(payload);
  })
);

// POST /api/auth/reset-password
router.post(
  '/reset-password',
  asyncHandler(async (req, res) => {
    const { email, code, newPassword } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Email is required.' });
    }
    if (!code || !String(code).trim()) {
      return res.status(400).json({ error: 'Reset code is required.' });
    }
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (
      !user ||
      !user.reset_code_hash ||
      !user.reset_code_expires ||
      user.reset_code_expires.getTime() < Date.now() ||
      user.reset_code_hash !== hashResetCode(String(code).trim())
    ) {
      return res.status(400).json({ error: 'Invalid or expired reset code.' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.reset_code_hash = null;
    user.reset_code_expires = null;
    await user.save();

    return res.json({ message: 'Password updated! You can now log in with your new password.' });
  })
);

// GET /api/auth/me
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const [savedCount, bookingsCount, listingsCount] = await Promise.all([
      SavedListing.countDocuments({ user_id: user._id }),
      Booking.countDocuments({ user_id: user._id, status: { $ne: 'Cancelled' } }),
      Listing.countDocuments({ user_id: user._id })
    ]);

    return res.json({
      user: user.toJSON(),
      stats: {
        savedCount,
        bookingsCount,
        listingsCount
      }
    });
  })
);

// PATCH /api/auth/me
router.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Full name cannot be empty.' });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name: name.trim() },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    return res.json({
      message: 'Profile updated successfully',
      user: user.toJSON()
    });
  })
);

// PATCH /api/auth/password
router.patch(
  '/password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword) {
      return res.status(400).json({ error: 'Current password is required.' });
    }
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.json({ message: 'Password changed successfully.' });
  })
);

module.exports = router;
