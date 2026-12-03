import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validatePostContent,
  validateCommentText,
  canModifyItem,
  filterFeedPosts,
  extractTrendingTopics,
} from './feedHelpers.js';

const SAMPLE_POSTS = [
  {
    id: 'p1',
    author: { id: 'emp_01', name: 'Elena Vance' },
    topic: 'Company News',
    likesCount: 15,
    commentsCount: 4,
    createdAt: '2026-11-30T13:00:00.000Z',
  },
  {
    id: 'p2',
    author: { id: 'emp_02', name: 'Marcus Chen' },
    topic: 'Engineering',
    likesCount: 9,
    commentsCount: 2,
    createdAt: '2026-11-30T11:00:00.000Z',
  },
  {
    id: 'p3',
    author: { id: 'emp_03', name: 'Priya Nair' },
    topic: 'Engineering',
    likesCount: 20,
    commentsCount: 6,
    createdAt: '2026-11-26T09:00:00.000Z',
  },
];

test('validatePostContent requires text or valid image file', () => {
  assert.notEqual(validatePostContent({ text: '   ', imageFile: null }), '');
  assert.equal(validatePostContent({ text: 'Shipping Phase 3!', imageFile: null }), '');
  assert.equal(
    validatePostContent({
      text: '',
      imageFile: { type: 'image/png', size: 1024 },
    }),
    ''
  );
  assert.notEqual(
    validatePostContent({
      text: '',
      imageFile: { type: 'application/pdf', size: 1024 },
    }),
    ''
  );
});

test('validateCommentText enforces non-empty and max length', () => {
  assert.notEqual(validateCommentText('  '), '');
  assert.equal(validateCommentText('Great update!'), '');
  assert.notEqual(validateCommentText('a'.repeat(601)), '');
});

test('canModifyItem grants edit/delete strictly to the item author', () => {
  assert.equal(canModifyItem('emp_01', 'emp_01'), true);
  assert.equal(canModifyItem('emp_02', 'emp_01'), false);
  assert.equal(canModifyItem(null, 'emp_01'), false);
});

test('filterFeedPosts supports mine, saved, and topic filters sorted newest first', () => {
  const mine = filterFeedPosts(SAMPLE_POSTS, { filter: 'mine', currentUserId: 'emp_01' });
  assert.deepEqual(
    mine.map((p) => p.id),
    ['p1']
  );

  const saved = filterFeedPosts(SAMPLE_POSTS, { filter: 'saved', savedIds: ['p3', 'p1'] });
  assert.deepEqual(
    saved.map((p) => p.id),
    ['p1', 'p3']
  );

  const byTopic = filterFeedPosts(SAMPLE_POSTS, { topic: 'Engineering' });
  assert.deepEqual(
    byTopic.map((p) => p.id),
    ['p2', 'p3']
  );
});

test('extractTrendingTopics ranks topics by post count and engagement', () => {
  const trending = extractTrendingTopics(SAMPLE_POSTS);
  assert.equal(trending[0].topic, 'Engineering');
  assert.equal(trending[0].postsCount, 2);
  assert.equal(trending[1].topic, 'Company News');
});
