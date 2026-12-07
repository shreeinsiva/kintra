import { Router } from 'express';
import mongoose from 'mongoose';
import Comment from '../models/comments.js';
import Post from '../models/post.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { toPublicComment } from '../utils/serializers.js';
import { sendNotFound, sendServerError } from '../utils/http.js';

const router = Router();

router.get('/posts/:id/comments', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id) || !(await Post.exists({ _id: id }))) {
      return sendNotFound(res, 'Post');
    }

    const comments = await Comment.find({ postId: id })
      .sort({ createdAt: 1 })
      .populate('authorId');

    res.json({ comments: comments.map(toPublicComment) });
  } catch (err) {
    sendServerError(res, err);
  }
});

router.post('/posts/:id/comments', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id) || !(await Post.exists({ _id: id }))) {
      return sendNotFound(res, 'Post');
    }

    const { text } = req.body;
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({
        message: 'Comment text is required.',
        code: 'VALIDATION_ERROR',
        fieldErrors: { text: 'Comment text is required.' },
      });
    }

    const comment = await Comment.create({
      postId: id,
      authorId: req.user._id,
      text: text.trim(),
    });
    await comment.populate('authorId');
    const commentsCount = await Comment.countDocuments({ postId: id });

    res.status(201).json({
      comment: toPublicComment(comment),
      commentsCount,
    });
  } catch (err) {
    sendServerError(res, err);
  }
});

router.put('/comments/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return sendNotFound(res, 'Comment');

    const comment = await Comment.findById(id);
    if (!comment) return sendNotFound(res, 'Comment');
    if (String(comment.authorId) !== String(req.user._id)) {
      return res.status(403).json({
        message: 'You can only edit your own comments.',
        code: 'FORBIDDEN',
      });
    }

    const { text } = req.body;
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({
        message: 'Comment text is required.',
        code: 'VALIDATION_ERROR',
        fieldErrors: { text: 'Comment text is required.' },
      });
    }

    comment.text = text.trim();
    await comment.save();
    await comment.populate('authorId');
    res.json({ comment: toPublicComment(comment) });
  } catch (err) {
    sendServerError(res, err);
  }
});

router.delete('/comments/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return sendNotFound(res, 'Comment');

    const comment = await Comment.findById(id);
    if (!comment) return sendNotFound(res, 'Comment');
    if (String(comment.authorId) !== String(req.user._id)) {
      return res.status(403).json({
        message: 'You can only delete your own comments.',
        code: 'FORBIDDEN',
      });
    }

    const postId = comment.postId;
    await comment.deleteOne();
    const commentsCount = await Comment.countDocuments({ postId });
    res.json({ message: 'Comment deleted.', commentsCount });
  } catch (err) {
    sendServerError(res, err);
  }
});

export default router;
