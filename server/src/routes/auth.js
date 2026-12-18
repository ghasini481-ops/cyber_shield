
const router = require('express').Router();

const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('../models/User');
const { protect } = require('../middleware/auth');

// Generate JWT token
const tokenFor = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role
    },
    process.env.JWT_SECRET || 'development_only_change_me',
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    }
  );
};

// ===============================
// REGISTER CITIZEN
// ===============================

router.post(
  '/register',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 80 }),

    body('email')
      .isEmail()
      .normalizeEmail(),

    body('password')
      .isLength({ min: 8 })
  ],
  async (req, res) => {

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Enter a valid name, email and password (8+ characters).'
      });
    }

    try {

      const { name, email, password } = req.body;

      const existingUser = await User.findOne({ email });

      if (existingUser) {
        return res.status(409).json({
          message: 'Email already registered'
        });
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      const user = await User.create({
        name,
        email,
        passwordHash: hashedPassword,
        role: 'citizen'
      });

      res.status(201).json({
        token: tokenFor(user),

        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      });

    } catch (e) {

      console.error('REGISTRATION ERROR:', e);

      res.status(500).json({
        message: 'Registration failed'
      });

    }
  }
);

// ===============================
// LOGIN
// ===============================

router.post('/login', async (req, res) => {

  try {

    const email = String(req.body.email || '')
      .toLowerCase()
      .trim();

    const password = req.body.password || '';

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required'
      });
    }

    console.log('Login attempt:', email);

    const user = await User.findOne({ email });

    if (!user) {
      console.log('Login failed: User not found');

      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    if (!user.active) {
      console.log('Login failed: User account inactive');

      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!passwordMatch) {
      console.log('Login failed: Password mismatch');

      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    const token = tokenFor(user);

    console.log('Login successful:', email);

    return res.json({
      token,

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (e) {

    console.error('LOGIN ERROR:', e);

    return res.status(500).json({
      message: 'Login failed'
    });

  }

});

// ===============================
// GET CURRENT USER
// ===============================

router.get('/me', protect, (req, res) => {

  res.json({
    user: req.user
  });

});

module.exports = router;
