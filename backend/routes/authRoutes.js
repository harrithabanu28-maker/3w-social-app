const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

/**
 * Generates a signed JWT for the given user ID.
 */
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'dev_secret_key', { expiresIn: '7d' });

/**
 * Formats a safe user payload (never exposing password) with daily reward status.
 */
const formatUserPayload = (user) => {
  const today = new Date().toISOString().slice(0, 10);
  const firstPostClaimed = user.lastPostRewardDate === today;
  const engageCount = user.dailyEngageDate === today ? user.dailyEngagePosts.length : 0;
  const ptsLeft = (firstPostClaimed ? 0 : 100) + Math.max(0, 15 - engageCount) * 5;

  return {
    id: user._id,
    username: user.username,
    email: user.email,
    points: user.points,
    rewards: {
      firstPostClaimed,
      engageCount,
      engageLimit: 15,
      ptsLeft,
    },
  };
};

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedUsername = username.trim();

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: trimmedUsername }],
    });

    if (existingUser) {
      const conflictField =
        existingUser.email === normalizedEmail ? 'Email' : 'Username';
      return res.status(409).json({ message: `${conflictField} is already registered` });
    }

    const user = await User.create({
      username: trimmedUsername,
      email: normalizedEmail,
      password,
    });

    return res.status(201).json({
      token: generateToken(user._id),
      user: formatUserPayload(user),
    });
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Signup failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    return res.json({
      token: generateToken(user._id),
      user: formatUserPayload(user),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Login failed' });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  return res.json({ user: formatUserPayload(req.user) });
});

module.exports = router;
module.exports.formatUserPayload = formatUserPayload;
