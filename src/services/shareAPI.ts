const API_URL = '/api/shares';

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
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'Request failed');
  }

  return response.json();
};

export interface ShareSettings {
  accessType?: 'view' | 'download';
  expiresAt?: string | null;
  password?: string;
  pin?: string;
  oneTimeAccess?: boolean;
  maxOpens?: number | null;
  watermark?: {
    enabled: boolean;
    text?: string;
    includeEmail?: boolean;
    includeDate?: boolean;
    position?: 'center' | 'corner' | 'diagonal';
    opacity?: number;
    fontSize?: number;
  };
}

export interface ShareResponse {
  shareId: string;
  shareToken: string;
  expiresAt: string | null;
  accessType: string;
  watermark: ShareSettings['watermark'];
}

export const shareAPI = {
  // Create a share link with watermark settings
  createShare: async (documentId: string, settings: ShareSettings): Promise<ShareResponse> => {
    return fetchWithAuth(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentId, ...settings }),
    });
  },

  // Get all shares for current user
  getShares: async (): Promise<any[]> => {
    return fetchWithAuth(API_URL);
  },

  // Delete a share
  deleteShare: async (shareId: string): Promise<void> => {
    await fetchWithAuth(`${API_URL}/${shareId}`, {
      method: 'DELETE',
    });
  },

  // Access shared document (for public access)
  accessSharedDocument: async (token: string, password?: string, pin?: string): Promise<{
    url: string;
    mimeType: string;
    name: string;
  }> => {
    const response = await fetch(`${API_URL}/${token}/access`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, pin }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Access denied' }));
      throw new Error(error.message);
    }

    return response.json();
  },
};
