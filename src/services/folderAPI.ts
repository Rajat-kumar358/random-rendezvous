const API_URL = '/api/folders';

interface Folder {
  _id: string;
  userId: string;
  name: string;
  parentId: string | null;
  color: string;
  isPinned: boolean;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  children?: Folder[];
}

interface FolderContents {
  subfolders: Folder[];
  documents: any[];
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

export const folderAPI = {
  // Create folder
  createFolder: async (name: string, parentId?: string, color?: string): Promise<Folder> => {
    return fetchWithAuth(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, parentId, color }),
    });
  },

  // Get folders (by parent)
  getFolders: async (parentId?: string): Promise<Folder[]> => {
    const query = parentId ? `?parentId=${parentId}` : '';
    return fetchWithAuth(`${API_URL}${query}`);
  },

  // Get folder tree
  getFolderTree: async (): Promise<Folder[]> => {
    return fetchWithAuth(`${API_URL}/tree`);
  },

  // Get single folder
  getFolder: async (id: string): Promise<Folder> => {
    return fetchWithAuth(`${API_URL}/${id}`);
  },

  // Update folder
  updateFolder: async (id: string, data: { name?: string; color?: string; isPinned?: boolean }): Promise<Folder> => {
    return fetchWithAuth(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  },

  // Delete folder
  deleteFolder: async (id: string): Promise<void> => {
    await fetchWithAuth(`${API_URL}/${id}`, {
      method: 'DELETE',
    });
  },

  // Get folder contents (subfolders + documents)
  getFolderContents: async (id: string): Promise<FolderContents> => {
    return fetchWithAuth(`${API_URL}/${id}/contents`);
  },

  // Get trash contents
  getTrash: async (): Promise<{ documents: any[]; folders: Folder[] }> => {
    return fetchWithAuth(`${API_URL}/trash`);
  },

  // Empty trash
  emptyTrash: async (): Promise<void> => {
    await fetchWithAuth(`${API_URL}/trash`, {
      method: 'DELETE',
    });
  },

  // Restore folder from trash
  restoreFolder: async (id: string): Promise<Folder> => {
    return fetchWithAuth(`${API_URL}/${id}/restore`, {
      method: 'PUT',
    });
  },

  // Permanently delete folder
  permanentDeleteFolder: async (id: string): Promise<void> => {
    await fetchWithAuth(`${API_URL}/${id}/permanent`, {
      method: 'DELETE',
    });
  },
};

export type { Folder, FolderContents };
