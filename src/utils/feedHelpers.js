/**
 * Pure Social Feed helper utilities for validation, filtering, authorization, and topic trends.
 */

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validatePostImage(file) {
  if (!file) return '';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Image must be JPG, PNG, WebP, or GIF.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image must be smaller than 5 MB.';
  }
  return '';
}

export function validatePostContent({ text = '', imageFile = null } = {}) {
  const trimmed = String(text || '').trim();
  const imageErr = validatePostImage(imageFile);
  if (imageErr) return imageErr;
  if (!trimmed && !imageFile) {
    return 'Write an update or attach an image before posting.';
  }
  if (trimmed.length > 2000) {
    return 'Post text must be 2,000 characters or fewer.';
  }
  return '';
}

export function validateCommentText(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return 'Comment cannot be empty.';
  if (trimmed.length > 600) return 'Comment must be 600 characters or fewer.';
  return '';
}

export function canModifyItem(authorId, currentUserId) {
  if (!authorId || !currentUserId) return false;
  return String(authorId) === String(currentUserId);
}

export function filterFeedPosts(
  posts,
  { filter = 'all', currentUserId = null, savedIds = [], topic = '' } = {}
) {
  const savedSet = new Set(savedIds);
  const normalizedTopic = String(topic || '').trim().toLowerCase();

  let list = [...posts];

  if (filter === 'mine' && currentUserId) {
    list = list.filter((p) => String(p.author?.id || p.authorId) === String(currentUserId));
  } else if (filter === 'saved') {
    list = list.filter((p) => savedSet.has(p.id));
  } else if (filter === 'recent') {
    const cutoff = Date.now() - 48 * 60 * 60 * 1000;
    const recentOnly = list.filter((p) => new Date(p.createdAt).getTime() >= cutoff);
    list = recentOnly.length > 0 ? recentOnly : list;
  }

  if (normalizedTopic) {
    list = list.filter((p) =>
      String(p.topic || '')
        .trim()
        .toLowerCase() === normalizedTopic
    );
  }

  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return list;
}

export function extractTrendingTopics(posts = [], limit = 5) {
  const counts = new Map();

  for (const post of posts) {
    const topic = String(post.topic || '').trim();
    if (!topic) continue;
    const prev = counts.get(topic) || { topic, postsCount: 0, engagement: 0 };
    prev.postsCount += 1;
    prev.engagement += Number(post.likesCount || 0) + Number(post.commentsCount || 0);
    counts.set(topic, prev);
  }

  return Array.from(counts.values())
    .sort((a, b) => b.postsCount - a.postsCount || b.engagement - a.engagement)
    .slice(0, limit);
}
