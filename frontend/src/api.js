const API_BASE = import.meta.env.VITE_API_URL || '/api';

/**
 * Helper to make authenticated or public API requests.
 */
async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Cannot reach backend server. Make sure backend is running on port 5000.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      data?.message || `Server error (${response.status}). Make sure backend and MongoDB are running.`
    );
  }

  return data || {};
}

export const api = {
  signup: (payload) =>
    request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => request('/auth/me'),

  getPosts: ({ page = 1, limit = 5, search = '', filter = 'all' } = {}) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      search,
      filter,
    });
    return request(`/posts?${params.toString()}`);
  },

  createPost: ({ text, imageUrl, imageFile, isPromotion, poll, promotion }) => {
    if (imageFile) {
      const formData = new FormData();
      formData.append('text', text || '');
      formData.append('isPromotion', String(Boolean(isPromotion)));
      if (poll) formData.append('poll', JSON.stringify(poll));
      if (promotion) formData.append('promotion', JSON.stringify(promotion));
      formData.append('imageFile', imageFile);
      return request('/posts', {
        method: 'POST',
        body: formData,
      });
    }

    return request('/posts', {
      method: 'POST',
      body: JSON.stringify({ text, imageUrl, isPromotion, poll, promotion }),
    });
  },

  votePoll: (postId, optionIndex) =>
    request(`/posts/${postId}/vote`, {
      method: 'PUT',
      body: JSON.stringify({ optionIndex }),
    }),

  toggleLike: (postId) =>
    request(`/posts/${postId}/like`, {
      method: 'PUT',
    }),

  addComment: (postId, text) =>
    request(`/posts/${postId}/comment`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  deletePost: (postId) =>
    request(`/posts/${postId}`, {
      method: 'DELETE',
    }),
};
