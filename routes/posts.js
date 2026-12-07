import { Router } from 'express';
import mongoose from 'mongoose';
import Post from '../models/post.js';
import Comment from '../models/comments.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { notify } from '../utils/notify.js';
import { snippet, toPublicPost } from '../utils/serializers.js';
import { sendNotFound, sendServerError } from '../utils/http.js';
import { upload } from '../utils/uploads.js';

const router = Router();

// POST /api/posts
router.post('/', requireAuth, upload.single('image'), async (req, res) => {
  try {
    const { text, topic } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({
        message: 'Post text is required.',
        code: 'VALIDATION_ERROR',
        fieldErrors: { text: 'Post text is required.' },
      });
    }
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';
    const post = await Post.create({
      authorId: req.user._id,
      text: text.trim(),
      topic: topic || 'General',
      imageUrl,
    });
    await post.populate('authorId');
    res.status(201).json({ post: toPublicPost(post, req.user._id) });
  } catch (err) {
    sendServerError(res, err);
  }
});

// GET /api/posts
router.get('/', requireAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 4;
    const filterName = req.query.filter || 'all';

    const filter = {};
    if (filterName === 'mine') filter.authorId = req.user._id;
    if (filterName === 'recent') {
      filter.createdAt = { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) };
    }
    if (req.query.topic) filter.topic = req.query.topic;

    const total = await Post.countDocuments(filter);
    const posts = await Post.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('authorId');

    const counts = await Promise.all(posts.map((p) => Comment.countDocuments({ postId: p._id })));

    const totalPages = Math.ceil(total / limit);
    res.json({
      posts: posts.map((p, i) => toPublicPost(p, req.user._id, counts[i])),
      pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    });
  } catch (err) {
    sendServerError(res, err);
  }
});

router.get('/me/stats', requireAuth, async (req, res) => {
  try {
    const [stats] = await Post.aggregate([
      { $match: { authorId: req.user._id } },
      {
        $group: {
          _id: null,
          postsCount: { $sum: 1 },
          likesReceived: {
            $sum: { $size: { $ifNull: ['$likedBy', []] } },
          },
        },
      },
    ]);

    res.json({
      postsCount: stats?.postsCount || 0,
      likesReceived: stats?.likesReceived || 0,
    });
  } catch (err) {
    sendServerError(res, err);
  }
});

// GET /api/posts/:id
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return sendNotFound(res, 'Post');

    const post = await Post.findById(id).populate('authorId');
    if (!post) return sendNotFound(res, 'Post');

    const commentsCount = await Comment.countDocuments({ postId: post._id });
    res.json({ post: toPublicPost(post, req.user._id, commentsCount) });
  } catch (err) {
    sendServerError(res, err);
  }
});

// PUT /api/posts/:id
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return sendNotFound(res, 'Post');

    const post = await Post.findById(id);
    if (!post) return sendNotFound(res, 'Post');

    if (String(post.authorId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only edit your own posts.', code: 'FORBIDDEN' });
    }

    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({
        message: 'Post text is required.',
        code: 'VALIDATION_ERROR',
        fieldErrors: { text: 'Post text is required.' },
      });
    }

    post.text = text.trim();
    await post.save();
    await post.populate('authorId');
    const commentsCount = await Comment.countDocuments({ postId: post._id });

    res.json({ post: toPublicPost(post, req.user._id, commentsCount) });
  } catch (err) {
    sendServerError(res, err);
  }
});

// DELETE /api/posts/:id
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return sendNotFound(res, 'Post');

    const post = await Post.findById(id);
    if (!post) return sendNotFound(res, 'Post');

    if (String(post.authorId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete your own posts.', code: 'FORBIDDEN' });
    }

    await Comment.deleteMany({ postId: post._id });
    await post.deleteOne();

    res.json({ message: 'Post deleted.', id: String(post._id) });
  } catch (err) {
    sendServerError(res, err);
  }
});

// POST /api/posts/:id/like
router.post('/:id/like', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return sendNotFound(res, 'Post');

    const before = await Post.findById(id);
    if (!before) return sendNotFound(res, 'Post');
    const alreadyLiked = before.likedBy.some((uid) => String(uid) === String(req.user._id));

    const post = await Post.findByIdAndUpdate(id, { $addToSet: { likedBy: req.user._id } }, { new: true });

    if (!alreadyLiked) {
      await notify({
        recipientId: post.authorId,
        actor: req.user,
        type: 'liked',
        message: `liked your post "${snippet(post.text)}".`,
      });
    }

    res.json({ postId: String(post._id), likedByMe: true, likesCount: post.likedBy.length });
  } catch (err) {
    sendServerError(res, err);
  }
});

// DELETE /api/posts/:id/like
router.delete('/:id/like', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return sendNotFound(res, 'Post');

    const post = await Post.findByIdAndUpdate(id, { $pull: { likedBy: req.user._id } }, { new: true });
    if (!post) return sendNotFound(res, 'Post');

    res.json({ postId: String(post._id), likedByMe: false, likesCount: post.likedBy.length });
  } catch (err) {
    sendServerError(res, err);
  }
});

export default router;