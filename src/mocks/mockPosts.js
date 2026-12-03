import { ApiError } from '../services/api';
import { simulateDelay } from './mockAuth';
import { getMockUsersSnapshot } from './mockDashboard';
import { filterFeedPosts } from '../utils/feedHelpers';
import { paginateItems } from '../utils/tableHelpers';

const POSTS_KEY = 'kintra_mock_posts_v1';
const COMMENTS_KEY = 'kintra_mock_comments_v1';
const SESSION_KEY = 'kintra_mock_session_v1';

const INITIAL_POSTS = [
  {
    id: 'post_01',
    authorId: 'emp_01',
    author: {
      id: 'emp_01',
      name: 'Elena Vance',
      role: 'Admin',
      department: 'People Operations',
      avatarUrl: '',
    },
    text: 'Thank you to everyone who joined our Q4 Product & Engineering Summit in the atrium this morning! We aligned on our Q1 hiring roadmap, hybrid studio hours, and internal tooling priorities.\n\nSlide deck and session notes are pinned in the shared drive — drop any follow-up questions in the thread below.',
    imageUrl: '/src/assets/images/feed_office_summit_1796099051380.jpg',
    topic: 'Company News',
    likedBy: ['emp_02', 'emp_03', 'emp_06', 'emp_08', 'emp_09'],
    likesCount: 5,
    commentsCount: 2,
    sharesCount: 3,
    createdAt: '2026-11-30T13:15:00.000Z',
    updatedAt: null,
  },
  {
    id: 'post_02',
    authorId: 'emp_03',
    author: {
      id: 'emp_03',
      name: 'Priya Nair',
      role: 'Employee',
      department: 'Product Design',
      avatarUrl: '',
    },
    text: 'Wrapped up the morning design crit on our updated navigation wireframes and keyboard focus guidelines. Every interactive surface now hits WCAG AA contrast in both light and dark modes.\n\nWould love feedback from frontend engineers before we freeze tokens on Thursday.',
    imageUrl: '/src/assets/images/feed_design_studio_1796099053020.jpg',
    topic: 'Design System',
    likedBy: ['emp_01', 'emp_02', 'emp_08', 'emp_10'],
    likesCount: 4,
    commentsCount: 2,
    sharesCount: 2,
    createdAt: '2026-11-30T11:40:00.000Z',
    updatedAt: null,
  },
  {
    id: 'post_03',
    authorId: 'emp_02',
    author: {
      id: 'emp_02',
      name: 'Marcus Chen',
      role: 'Manager',
      department: 'Engineering',
      avatarUrl: '',
    },
    text: 'API latency benchmark update: moving session lookup aggregation to an indexed MongoDB query cut p95 response time on /api/dashboard/sessions from 184ms down to 31ms.\n\nIf anyone wants to pair on indexing strategies for your Express routes, my Thursday office hours are open.',
    imageUrl: '',
    topic: 'Engineering',
    likedBy: ['emp_01', 'emp_04', 'emp_06', 'emp_11', 'emp_13'],
    likesCount: 5,
    commentsCount: 1,
    sharesCount: 4,
    createdAt: '2026-11-30T09:50:00.000Z',
    updatedAt: null,
  },
  {
    id: 'post_04',
    authorId: 'emp_06',
    author: {
      id: 'emp_06',
      name: 'Amina Okafor',
      role: 'Admin',
      department: 'Engineering',
      avatarUrl: '',
    },
    text: 'Warm welcome to Clara Lindqvist who joined Marketing as Brand Designer today! Say hello when you see her around the directory or in this Friday’s coffee roulette.',
    imageUrl: '',
    topic: 'Team Culture',
    likedBy: ['emp_01', 'emp_03', 'emp_05', 'emp_12', 'emp_14'],
    likesCount: 5,
    commentsCount: 1,
    sharesCount: 1,
    createdAt: '2026-11-30T08:30:00.000Z',
    updatedAt: null,
  },
  {
    id: 'post_05',
    authorId: 'emp_08',
    author: {
      id: 'emp_08',
      name: 'Hana Takahashi',
      role: 'Employee',
      department: 'Product Design',
      avatarUrl: '',
    },
    text: 'Just finished synthesizing 14 customer interviews on our onboarding flow. The #1 insight: teams want a faster way to filter active colleagues by department and see local working hours before scheduling handoffs.',
    imageUrl: '',
    topic: 'Design System',
    likedBy: ['emp_03', 'emp_09'],
    likesCount: 2,
    commentsCount: 0,
    sharesCount: 2,
    createdAt: '2026-11-29T16:20:00.000Z',
    updatedAt: null,
  },
  {
    id: 'post_06',
    authorId: 'emp_04',
    author: {
      id: 'emp_04',
      name: 'David Lindholm',
      role: 'Manager',
      department: 'Security',
      avatarUrl: '',
    },
    text: 'Quick reminder: we are rotating staging cookie signing keys tonight at 11:00 PM UTC. Production sessions will remain unaffected, and local dev environments only need a fresh sign-in.',
    imageUrl: '',
    topic: 'Engineering',
    likedBy: ['emp_02', 'emp_06', 'emp_13'],
    likesCount: 3,
    commentsCount: 0,
    sharesCount: 1,
    createdAt: '2026-11-29T13:05:00.000Z',
    updatedAt: null,
  },
  {
    id: 'post_07',
    authorId: 'emp_05',
    author: {
      id: 'emp_05',
      name: 'Sofia Reyes',
      role: 'Employee',
      department: 'Marketing',
      avatarUrl: '',
    },
    text: 'Our December company newsletter is now open for team shout-outs and launch milestones. Send me a short blurb by Wednesday afternoon if your squad shipped something worth celebrating!',
    imageUrl: '',
    topic: 'Company News',
    likedBy: ['emp_01', 'emp_07', 'emp_12'],
    likesCount: 3,
    commentsCount: 0,
    sharesCount: 0,
    createdAt: '2026-11-28T15:45:00.000Z',
    updatedAt: null,
  },
];

const INITIAL_COMMENTS = {
  post_01: [
    {
      id: 'cmt_01',
      postId: 'post_01',
      authorId: 'emp_02',
      author: {
        id: 'emp_02',
        name: 'Marcus Chen',
        department: 'Engineering',
        avatarUrl: '',
      },
      text: 'Loved how focused the Q1 session was. The shared timeline diagram cleared up two big dependencies for backend.',
      createdAt: '2026-11-30T13:28:00.000Z',
      updatedAt: null,
    },
    {
      id: 'cmt_02',
      postId: 'post_01',
      authorId: 'emp_01',
      author: {
        id: 'emp_01',
        name: 'Elena Vance',
        department: 'People Operations',
        avatarUrl: '',
      },
      text: 'Glad it helped! Recording link has also been added to the top of the notes doc.',
      createdAt: '2026-11-30T13:34:00.000Z',
      updatedAt: null,
    },
  ],
  post_02: [
    {
      id: 'cmt_03',
      postId: 'post_02',
      authorId: 'emp_10',
      author: {
        id: 'emp_10',
        name: 'Chloe Moreau',
        department: 'Engineering',
        avatarUrl: '',
      },
      text: 'The dark mode surface borders look super clean. I will test the focus rings across our tables today.',
      createdAt: '2026-11-30T12:05:00.000Z',
      updatedAt: null,
    },
    {
      id: 'cmt_04',
      postId: 'post_02',
      authorId: 'emp_01',
      author: {
        id: 'emp_01',
        name: 'Elena Vance',
        department: 'People Operations',
        avatarUrl: '',
      },
      text: 'Thank you for prioritizing accessibility from day one!',
      createdAt: '2026-11-30T12:18:00.000Z',
      updatedAt: null,
    },
  ],
  post_03: [
    {
      id: 'cmt_05',
      postId: 'post_03',
      authorId: 'emp_13',
      author: {
        id: 'emp_13',
        name: 'Mateo Silva',
        department: 'Engineering',
        avatarUrl: '',
      },
      text: '31ms p95 is huge! Count me in for Thursday office hours.',
      createdAt: '2026-11-30T10:12:00.000Z',
      updatedAt: null,
    },
  ],
  post_04: [
    {
      id: 'cmt_06',
      postId: 'post_04',
      authorId: 'emp_14',
      author: {
        id: 'emp_14',
        name: 'Clara Lindqvist',
        department: 'Marketing',
        avatarUrl: '',
      },
      text: 'Thank you so much for the warm welcome everyone! Excited to be here.',
      createdAt: '2026-11-30T08:52:00.000Z',
      updatedAt: null,
    },
  ],
};

function getCurrentMockUser() {
  try {
    const rawSession =
      localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!rawSession) return null;
    const session = JSON.parse(rawSession);
    const users = getMockUsersSnapshot();
    return users.find((u) => u.id === session.userId) || null;
  } catch {
    return null;
  }
}

function readPosts() {
  try {
    const raw = localStorage.getItem(POSTS_KEY);
    if (!raw) {
      localStorage.setItem(POSTS_KEY, JSON.stringify(INITIAL_POSTS));
      return [...INITIAL_POSTS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...INITIAL_POSTS];
  } catch {
    return [...INITIAL_POSTS];
  }
}

function writePosts(posts) {
  try {
    localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
  } catch {
    // Ignore quota errors
  }
}

function readCommentsMap() {
  try {
    const raw = localStorage.getItem(COMMENTS_KEY);
    if (!raw) {
      localStorage.setItem(COMMENTS_KEY, JSON.stringify(INITIAL_COMMENTS));
      return { ...INITIAL_COMMENTS };
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : { ...INITIAL_COMMENTS };
  } catch {
    return { ...INITIAL_COMMENTS };
  }
}

function writeCommentsMap(map) {
  try {
    localStorage.setItem(COMMENTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve) => {
    if (!file || typeof FileReader === 'undefined') {
      resolve('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

function enrichPostForUser(post, currentUserId) {
  const likedBy = Array.isArray(post.likedBy) ? post.likedBy : [];
  return {
    ...post,
    likesCount: likedBy.length,
    likedByMe: currentUserId ? likedBy.includes(currentUserId) : false,
  };
}

export async function mockGetPosts({
  filter = 'all',
  topic = '',
  savedIds = [],
  page = 1,
  limit = 4,
} = {}) {
  await simulateDelay(260);
  const currentUser = getCurrentMockUser();
  const currentUserId = currentUser?.id || null;

  const allPosts = readPosts().map((p) => enrichPostForUser(p, currentUserId));
  const filtered = filterFeedPosts(allPosts, {
    filter,
    currentUserId,
    savedIds,
    topic,
  });
  const paged = paginateItems(filtered, page, limit);

  return {
    posts: paged.data,
    pagination: paged.pagination,
    allPostsMeta: allPosts.map((p) => ({
      id: p.id,
      topic: p.topic,
      likesCount: p.likesCount,
      commentsCount: p.commentsCount,
    })),
  };
}

export async function mockGetPostById(id) {
  await simulateDelay(180);
  const currentUser = getCurrentMockUser();
  const post = readPosts().find((p) => p.id === id);
  if (!post) {
    throw new ApiError('Post not found.', { status: 404, code: 'NOT_FOUND' });
  }
  return { post: enrichPostForUser(post, currentUser?.id || null) };
}

export async function mockCreatePost({ text = '', imageFile = null, topic = 'Company News' }) {
  await simulateDelay(360);
  const currentUser = getCurrentMockUser();
  if (!currentUser) {
    throw new ApiError('You must be signed in to create a post.', { status: 401 });
  }

  const imageUrl = imageFile ? await readFileAsDataUrl(imageFile) : '';
  const nowIso = new Date().toISOString();

  const newPost = {
    id: `post_${Date.now()}`,
    authorId: currentUser.id,
    author: {
      id: currentUser.id,
      name: currentUser.name,
      role: currentUser.role || 'Employee',
      department: currentUser.department || 'General',
      avatarUrl: currentUser.avatarUrl || '',
    },
    text: String(text || '').trim(),
    imageUrl,
    topic: String(topic || 'General').trim(),
    likedBy: [],
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    createdAt: nowIso,
    updatedAt: null,
  };

  const posts = [newPost, ...readPosts()];
  writePosts(posts);

  return { post: enrichPostForUser(newPost, currentUser.id) };
}

export async function mockUpdatePost(id, { text }) {
  await simulateDelay(240);
  const currentUser = getCurrentMockUser();
  if (!currentUser) {
    throw new ApiError('Authentication required.', { status: 401 });
  }

  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === id);
  if (idx === -1) {
    throw new ApiError('Post not found.', { status: 404 });
  }
  if (posts[idx].authorId !== currentUser.id) {
    throw new ApiError('You can only edit your own posts.', { status: 403 });
  }

  const updated = {
    ...posts[idx],
    text: String(text || '').trim(),
    updatedAt: new Date().toISOString(),
  };
  posts[idx] = updated;
  writePosts(posts);

  return { post: enrichPostForUser(updated, currentUser.id) };
}

export async function mockDeletePost(id) {
  await simulateDelay(240);
  const currentUser = getCurrentMockUser();
  if (!currentUser) {
    throw new ApiError('Authentication required.', { status: 401 });
  }

  const posts = readPosts();
  const target = posts.find((p) => p.id === id);
  if (!target) {
    throw new ApiError('Post not found.', { status: 404 });
  }
  if (target.authorId !== currentUser.id) {
    throw new ApiError('You can only delete your own posts.', { status: 403 });
  }

  writePosts(posts.filter((p) => p.id !== id));

  const commentsMap = readCommentsMap();
  if (commentsMap[id]) {
    delete commentsMap[id];
    writeCommentsMap(commentsMap);
  }

  return { message: 'Post deleted.', id };
}

export async function mockToggleLike(id, shouldLike) {
  await simulateDelay(140);
  const currentUser = getCurrentMockUser();
  if (!currentUser) {
    throw new ApiError('Authentication required.', { status: 401 });
  }

  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === id);
  if (idx === -1) {
    throw new ApiError('Post not found.', { status: 404 });
  }

  const existing = Array.isArray(posts[idx].likedBy) ? posts[idx].likedBy : [];
  const nextLikedBy = shouldLike
    ? Array.from(new Set([...existing, currentUser.id]))
    : existing.filter((uid) => uid !== currentUser.id);

  posts[idx] = {
    ...posts[idx],
    likedBy: nextLikedBy,
    likesCount: nextLikedBy.length,
  };
  writePosts(posts);

  return {
    postId: id,
    likedByMe: shouldLike,
    likesCount: nextLikedBy.length,
  };
}

export async function mockGetComments(postId) {
  await simulateDelay(200);
  const commentsMap = readCommentsMap();
  const comments = Array.isArray(commentsMap[postId]) ? commentsMap[postId] : [];
  return { comments };
}

export async function mockAddComment(postId, { text }) {
  await simulateDelay(220);
  const currentUser = getCurrentMockUser();
  if (!currentUser) {
    throw new ApiError('Authentication required.', { status: 401 });
  }

  const posts = readPosts();
  const postIdx = posts.findIndex((p) => p.id === postId);
  if (postIdx === -1) {
    throw new ApiError('Post not found.', { status: 404 });
  }

  const newComment = {
    id: `cmt_${Date.now()}`,
    postId,
    authorId: currentUser.id,
    author: {
      id: currentUser.id,
      name: currentUser.name,
      department: currentUser.department || 'General',
      avatarUrl: currentUser.avatarUrl || '',
    },
    text: String(text || '').trim(),
    createdAt: new Date().toISOString(),
    updatedAt: null,
  };

  const commentsMap = readCommentsMap();
  const existing = Array.isArray(commentsMap[postId]) ? commentsMap[postId] : [];
  const nextComments = [...existing, newComment];
  commentsMap[postId] = nextComments;
  writeCommentsMap(commentsMap);

  posts[postIdx] = {
    ...posts[postIdx],
    commentsCount: nextComments.length,
  };
  writePosts(posts);

  return { comment: newComment, commentsCount: nextComments.length };
}

export async function mockUpdateComment(commentId, { text }) {
  await simulateDelay(190);
  const currentUser = getCurrentMockUser();
  if (!currentUser) {
    throw new ApiError('Authentication required.', { status: 401 });
  }

  const commentsMap = readCommentsMap();
  let updatedComment = null;

  for (const postId of Object.keys(commentsMap)) {
    const list = commentsMap[postId] || [];
    const idx = list.findIndex((c) => c.id === commentId);
    if (idx !== -1) {
      if (list[idx].authorId !== currentUser.id) {
        throw new ApiError('You can only edit your own comments.', { status: 403 });
      }
      updatedComment = {
        ...list[idx],
        text: String(text || '').trim(),
        updatedAt: new Date().toISOString(),
      };
      list[idx] = updatedComment;
      commentsMap[postId] = list;
      writeCommentsMap(commentsMap);
      break;
    }
  }

  if (!updatedComment) {
    throw new ApiError('Comment not found.', { status: 404 });
  }

  return { comment: updatedComment };
}

export async function mockDeleteComment(commentId) {
  await simulateDelay(190);
  const currentUser = getCurrentMockUser();
  if (!currentUser) {
    throw new ApiError('Authentication required.', { status: 401 });
  }

  const commentsMap = readCommentsMap();
  let targetPostId = null;

  for (const postId of Object.keys(commentsMap)) {
    const list = commentsMap[postId] || [];
    const found = list.find((c) => c.id === commentId);
    if (found) {
      if (found.authorId !== currentUser.id) {
        throw new ApiError('You can only delete your own comments.', { status: 403 });
      }
      const remaining = list.filter((c) => c.id !== commentId);
      commentsMap[postId] = remaining;
      writeCommentsMap(commentsMap);
      targetPostId = postId;

      const posts = readPosts();
      const postIdx = posts.findIndex((p) => p.id === postId);
      if (postIdx !== -1) {
        posts[postIdx] = {
          ...posts[postIdx],
          commentsCount: remaining.length,
        };
        writePosts(posts);
      }

      return { id: commentId, postId, commentsCount: remaining.length };
    }
  }

  if (!targetPostId) {
    throw new ApiError('Comment not found.', { status: 404 });
  }
  return { id: commentId };
}
