// API Configuration
// For production on Vercel, the API is at the same domain

const getBaseUrl = () => {
  // If VITE_API_URL is set (production), use it
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // Check if we're in production (Vercel)
  if (import.meta.env.PROD) {
    // In production, use the current window location
    if (typeof window !== 'undefined') {
      return window.location.origin;
    }
  }
  
  // Default to localhost for development
  return 'http://localhost:5173';
};

export const API_BASE_URL = getBaseUrl();
export const API_URL = `${API_BASE_URL}/api`;
