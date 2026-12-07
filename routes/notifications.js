import { Router } from 'express';
import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { toPublicNotification } from '../utils/serializers.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const notifications = await Notification.find({ recipientId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    const unreadCount = await Notification.countDocuments({ recipientId: req.user._id, read: false });
    res.json({ notifications: notifications.map(toPublicNotification), unreadCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Something went wrong on the server.', code: 'SERVER_ERROR' });
  }
});

router.patch('/:id/read', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Notification not found.', code: 'NOT_FOUND' });
    }
    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipientId: req.user._id },
      { read: true },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.', code: 'NOT_FOUND' });
    }
    const unreadCount = await Notification.countDocuments({ recipientId: req.user._id, read: false });
    res.json({ notification: toPublicNotification(notification), unreadCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Something went wrong on the server.', code: 'SERVER_ERROR' });
  }
});

export default router;