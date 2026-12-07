import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Session from '../models/session.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { toPublicUser } from '../utils/serializers.js';
import { cookieOptions,COOKIE_MAX_AGE } from '../utils/cookies.js';
import { getToken } from '../utils/token.js';
const router = Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Name,email and password are required.',
        code: 'VALIDATION_ERROR',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      return res.status(409).json({
        message: 'An account with this eamil already taken',
        code: 'EMAIL_TAKEN',
        fieldErrors: { email: 'This email is already registered.' },
      });
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email: normalizedEmail, password: hash });

    res.status(201).json({
      message: 'Account created successfullly.',
      user: toPublicUser(user),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Something went wrong.', code: 'SERVER_ERROR' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required.',
        code: 'VALIDATION_ERROR',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;

    if (!passwordMatches) {
      return res.status(401).json({
        message: 'Invalid email or password.',
        code: 'INVALID_CREDENTIALS',
      });
    }

    const now = new Date();
    user.status = 'online';
    user.lastLoginAt = now;
    user.lastActiveAt = now;
    await user.save();

    await Session.create({
      userId: user.id,
      loginAt: now,
      lastActiveAt: now,
    });

    const token = jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, {
      ...cookieOptions,
      maxAge: COOKIE_MAX_AGE,
    });

    res.cookie('token', token, {...cookieOptions, maxAge: COOKIE_MAX_AGE});
    res.json({ message: 'Signed in successfully.', user: toPublicUser(user) });
  } 
  
  catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Something went wrong on the server.', code: 'SERVER_ERROR' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: toPublicUser(req.user) });
});

router.post('/logout', async (req, res) => {
  try {
    const token = getToken(req);
    if (token) {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const now = new Date();
      const openSessions = await Session.find({ userId: payload.id, endedAt: null });
      let seconds = 0;

      for (const session of openSessions) {
        seconds += Math.round((now - session.loginAt) / 1000);
      }

      await Session.updateMany(
        { userId: payload.id, endedAt: null },
        { endedAt: now }
      );
      await User.findByIdAndUpdate(payload.id, {
        status: 'offline',
        lastActiveAt: now,
        $inc: { totalLoginSeconds: seconds },
      });
    }
  } catch (err) {
    console.error('Logout session cleanup failed:', err);
  }
  const token = getToken(req);
  res.clearCookie('token', cookieOptions);
  res.json({ message: 'Signed out successfully.' });
});

export default router;
