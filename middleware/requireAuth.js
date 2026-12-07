import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Session from '../models/session.js';
import { getToken } from '../utils/token.js';
export async function requireAuth(req, res, next) {
  try {
    const token = getToken(req);

    if (!token) {
      return res.status(401).json({
        message: 'Not authenticated.',
        code: 'UNAUTHENTICATED',
      });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const now = new Date();
    const user = await User.findByIdAndUpdate(
      payload.id,
      { $set: { lastActiveAt: now } },
      { new: true }
    );

    if (!user) {
      return res.status(401).json({
        message: 'Session user not found.',
        code: 'UNAUTHENTICATED',
      });
    }

    await Session.updateMany(
      { userId: user._id, endedAt: null },
      { $set: { lastActiveAt: now } }
    );

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      message: 'Your session has expired. Please sign in again.',
      code: 'TOKEN_INVALID',
    });
  }
}
