import { API_URL } from '../config';

const DOCS_URL = `${API_URL}/documents`;

interface Document {
  _id: string;
  userId: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  folderId: string | null;
  docType: string;
  issueDate: string | null;
  expiryDate: string | null;
  notes: string;
  tags: string[];
  isFavorite: boolean;
  isDeleted: boolean;
  version: number;
  // Sort order for drag & drop
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

interface GetDocumentsParams {
  folderId?: string | null;
  search?: string;
  type?: string;
  favorite?: boolean;
  deleted?: boolean;
  tags?: string;
  page?: number;
  limit?: number;
}

interface GetDocumentsResponse {
  documents: Document[];
  total: number;
  page: number;
  pages: number;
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
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'Request failed');
  }

  return response.json();
};

export const documentAPI = {
  // Upload documents
  upload: async (files: File[], folderId?: string): Promise<Document[]> => {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    if (folderId) {
      formData.append('folderId', folderId);
    }

    const token = getToken();
    const response = await fetch(`${DOCS_URL}/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Upload failed' }));
      throw new Error(error.message);
    }

    return response.json();
  },

  // Get all documents
  getDocuments: async (params: GetDocumentsParams = {}): Promise<GetDocumentsResponse> => {
    const queryParams = new URLSearchParams();
    if (params.folderId !== undefined) queryParams.append('folderId', String(params.folderId));
    if (params.search) queryParams.append('search', params.search);
    if (params.type) queryParams.append('type', params.type);
    if (params.favorite) queryParams.append('favorite', 'true');
    if (params.deleted) queryParams.append('deleted', 'true');
    if (params.tags) queryParams.append('tags', params.tags);
    if (params.page) queryParams.append('page', String(params.page));
    if (params.limit) queryParams.append('limit', String(params.limit));

    return fetchWithAuth(`${DOCS_URL}?${queryParams}`);
  },

  // Get single document
  getDocument: async (id: string): Promise<Document> => {
    return fetchWithAuth(`${DOCS_URL}/${id}`);
  },

  // Update document
  updateDocument: async (id: string, data: Partial<Document>): Promise<Document> => {
    return fetchWithAuth(`${DOCS_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  },

  // Toggle favorite
  toggleFavorite: async (id: string): Promise<Document> => {
    return fetchWithAuth(`${DOCS_URL}/${id}/favorite`, {
      method: 'PUT',
    });
  },

  // Delete document (move to trash)
  deleteDocument: async (id: string): Promise<void> => {
    await fetchWithAuth(`${DOCS_URL}/${id}`, {
      method: 'DELETE',
    });
  },

  // Restore document
  restoreDocument: async (id: string): Promise<Document> => {
    return fetchWithAuth(`${DOCS_URL}/${id}/restore`, {
      method: 'PUT',
    });
  },

  // Permanently delete
  permanentDelete: async (id: string): Promise<void> => {
    await fetchWithAuth(`${DOCS_URL}/${id}/permanent`, {
      method: 'DELETE',
    });
  },

  // Download document
  download: async (id: string): Promise<Blob> => {
    const token = getToken();
    const response = await fetch(`${DOCS_URL}/${id}/download`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Download failed');
    }

    return response.blob();
  },

  // Get preview URL
  getPreviewUrl: async (id: string): Promise<{ url: string; mimeType: string; name: string }> => {
    return fetchWithAuth(`${DOCS_URL}/${id}/preview`);
  },

  // Move to folder
  moveDocument: async (id: string, folderId: string | null): Promise<Document> => {
    return fetchWithAuth(`${DOCS_URL}/${id}/move`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folderId }),
    });
  },

  // Bulk operations
  bulkOperation: async (operation: string, documentIds: string[], options: Record<string, any> = {}): Promise<{ success: number; failed: number }> => {
    return fetchWithAuth(`${DOCS_URL}/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operation, documentIds, ...options }),
    });
  },

  // Get expiring documents
  getExpiringDocuments: async (days: number = 30): Promise<Document[]> => {
    return fetchWithAuth(`${DOCS_URL}/expiring?days=${days}`);
  },

  // Get popular documents
  getPopularDocuments: async (sortBy: 'views' | 'downloads' | 'total' = 'total', limit: number = 10): Promise<Document[]> => {
    return fetchWithAuth(`${DOCS_URL}/popular?sortBy=${sortBy}&limit=${limit}`);
  },

  // Get document statistics
  getDocumentStats: async (): Promise<{
    totalDocuments: number;
    totalViews: number;
    totalDownloads: number;
    totalStorageUsed: number;
    mostViewed: Array<{ _id: string; name: string; viewCount: number }>;
    mostDownloaded: Array<{ _id: string; name: string; downloadCount: number }>;
  }> => {
    return fetchWithAuth(`${DOCS_URL}/stats`);
  },

  // Import document from URL (Google Drive, Dropbox, etc.)
  importFromUrl: async (url: string, folderId?: string, name?: string): Promise<Document> => {
    return fetchWithAuth(`${DOCS_URL}/import-url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, folderId, name }),
    });
  },

  // Get import info (supported providers, file types)
  getImportInfo: async (): Promise<{
    supportedProviders: Array<{
      name: string;
      patterns: string[];
      note: string;
    }>;
    supportedFileTypes: string[];
    maxFileSize: string;
  }> => {
    return fetchWithAuth(`${DOCS_URL}/import-info`);
  },

  // Generate QR code for document
  generateQRCode: async (documentId: string): Promise<{
    qrCode: string;
    documentUrl: string;
    documentName: string;
  }> => {
    return fetchWithAuth(`${DOCS_URL}/${documentId}/qrcode`);
  },

  // Set password protection on document
  setPassword: async (documentId: string, password: string, enable: boolean = true): Promise<{
    isPasswordProtected: boolean;
    message: string;
  }> => {
    return fetchWithAuth(`${DOCS_URL}/${documentId}/password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, enable }),
    });
  },

  // Verify document password
  verifyPassword: async (documentId: string, password: string): Promise<{ success: boolean }> => {
    return fetchWithAuth(`${DOCS_URL}/${documentId}/verify-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
  },

  // Reorder documents (drag & drop)
  reorderDocuments: async (documentIds: string[], folderId?: string | null): Promise<void> => {
    return fetchWithAuth(`${DOCS_URL}/reorder`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentIds, folderId }),
    });
  },
};

// Extend Document interface to include new fields
export interface DocumentWithStats extends Document {
  viewCount: number;
  downloadCount: number;
  lastViewedAt: string | null;
  lastDownloadedAt: string | null;
  totalEngagement?: number;
}

export type { Document, GetDocumentsParams, GetDocumentsResponse };
