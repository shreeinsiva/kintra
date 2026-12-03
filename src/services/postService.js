import api, { USE_MOCK } from './api';
import { ENDPOINTS } from './endpoints';
import {
  mockAddComment,
  mockCreatePost,
  mockDeleteComment,
  mockDeletePost,
  mockGetComments,
  mockGetPostById,
  mockGetPosts,
  mockToggleLike,
  mockUpdateComment,
  mockUpdatePost,
} from '../mocks/mockPosts';

export const postService = {
  async getPosts(params = {}) {
    if (USE_MOCK) {
      return mockGetPosts(params);
    }
    const { data } = await api.get(ENDPOINTS.POSTS.LIST, { params });
    return data;
  },

  async getPostById(id) {
    if (USE_MOCK) {
      return mockGetPostById(id);
    }
    const { data } = await api.get(ENDPOINTS.POSTS.DETAIL(id));
    return data;
  },

  /**
   * Creates a new post. Sends multipart/form-data when an image file is attached.
   */
  async createPost({ text = '', imageFile = null, topic = 'Company News' }) {
    if (USE_MOCK) {
      return mockCreatePost({ text, imageFile, topic });
    }

    if (imageFile) {
      const formData = new FormData();
      formData.append('text', String(text || '').trim());
      if (topic) formData.append('topic', topic);
      formData.append('image', imageFile);

      const { data } = await api.post(ENDPOINTS.POSTS.CREATE, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    }

    const { data } = await api.post(ENDPOINTS.POSTS.CREATE, {
      text: String(text || '').trim(),
      topic,
    });
    return data;
  },

  async updatePost(id, { text }) {
    if (USE_MOCK) {
      return mockUpdatePost(id, { text });
    }
    const { data } = await api.put(ENDPOINTS.POSTS.DETAIL(id), {
      text: String(text || '').trim(),
    });
    return data;
  },

  async deletePost(id) {
    if (USE_MOCK) {
      return mockDeletePost(id);
    }
    const { data } = await api.delete(ENDPOINTS.POSTS.DETAIL(id));
    return data;
  },

  async likePost(id) {
    if (USE_MOCK) {
      return mockToggleLike(id, true);
    }
    const { data } = await api.post(ENDPOINTS.POSTS.LIKE(id));
    return data;
  },

  async unlikePost(id) {
    if (USE_MOCK) {
      return mockToggleLike(id, false);
    }
    const { data } = await api.delete(ENDPOINTS.POSTS.LIKE(id));
    return data;
  },

  async getComments(postId) {
    if (USE_MOCK) {
      return mockGetComments(postId);
    }
    const { data } = await api.get(ENDPOINTS.POSTS.COMMENTS(postId));
    return data;
  },

  async addComment(postId, { text }) {
    if (USE_MOCK) {
      return mockAddComment(postId, { text });
    }
    const { data } = await api.post(ENDPOINTS.POSTS.COMMENTS(postId), {
      text: String(text || '').trim(),
    });
    return data;
  },

  async updateComment(commentId, { text }) {
    if (USE_MOCK) {
      return mockUpdateComment(commentId, { text });
    }
    const { data } = await api.put(ENDPOINTS.COMMENTS.DETAIL(commentId), {
      text: String(text || '').trim(),
    });
    return data;
  },

  async deleteComment(commentId) {
    if (USE_MOCK) {
      return mockDeleteComment(commentId);
    }
    const { data } = await api.delete(ENDPOINTS.COMMENTS.DETAIL(commentId));
    return data;
  },
};
