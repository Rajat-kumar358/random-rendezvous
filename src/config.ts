// API Configuration
// For production on Vercel, the API is at the same domain

const getBaseUrl = () => {
  // If VITE_API_URL is set (production), use it
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // For Vercel production, use the current window location
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  
  // Default to localhost for development
  return '';
};

export const API_BASE_URL = getBaseUrl();
export const API_URL = `${API_BASE_URL}/api`;
