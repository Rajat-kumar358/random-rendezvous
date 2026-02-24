import { API_URL } from '../config';

const COMMENTS_URL = `${API_URL}/comments`;

interface Comment {
  _id: string;
  documentId: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    profilePicture?: string;
  };
  content: string;
  parentCommentId: string | null;
  mentions: string[];
  reactions: Array<{
    userId: string;
    emoji: string;
  }>;
  isEdited: boolean;
  editedAt: string | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  replies?: Comment[];
}

// Get auth token
const getToken = (): string | null => {
  return localStorage.getItem('token');
};

// Helper for fetch with auth
const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  const token = getToken();
  if (!token) {
    throw new Error('Not authenticated');
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'Request failed');
  }

  return response.json();
};

export const commentAPI = {
  // Add comment to document
  addComment: async (documentId: string, content: string, parentCommentId?: string): Promise<Comment> => {
    return fetchWithAuth(COMMENTS_URL, {
      method: 'POST',
      body: JSON.stringify({ documentId, content, parentCommentId }),
    });
  },

  // Get all comments for a document
  getComments: async (documentId: string): Promise<Comment[]> => {
    return fetchWithAuth(`${COMMENTS_URL}/${documentId}`);
  },

  // Get comment count for a document
  getCommentCount: async (documentId: string): Promise<{ count: number }> => {
    return fetchWithAuth(`${COMMENTS_URL}/${documentId}/count`);
  },

  // Update comment
  updateComment: async (commentId: string, content: string): Promise<Comment> => {
    return fetchWithAuth(`${COMMENTS_URL}/${commentId}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    });
  },

  // Delete comment
  deleteComment: async (commentId: string): Promise<{ message: string }> => {
    return fetchWithAuth(`${COMMENTS_URL}/${commentId}`, {
      method: 'DELETE',
    });
  },

  // Add/remove reaction
  addReaction: async (commentId: string, emoji: string): Promise<Comment> => {
    return fetchWithAuth(`${COMMENTS_URL}/${commentId}/reactions`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
  },
};

export type { Comment };
