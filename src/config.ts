// API Configuration
// For production, set VITE_API_URL in your .env file

export const API_BASE_URL = import.meta.env.VITE_API_URL || '';
export const API_URL = `${API_BASE_URL}/api`;
