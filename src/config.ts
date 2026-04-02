// API Configuration
// For production on Vercel, the API is at the same domain

// Check if we're in production mode
const isProd = import.meta.env.MODE === 'production';

const getBaseUrl = (): string => {
  // In production (Vercel), use relative URLs
  // This calls /api/* which Vercel routes to serverless functions
  if (isProd) {
    return '';
  }
  
  // In development, use localhost:5000 for the backend API server
  return 'http://localhost:5000';
};

export const API_BASE_URL = getBaseUrl();
export const API_URL = `${API_BASE_URL}/api`;
