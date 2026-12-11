import axios from 'axios';

/**
 * Normalize VITE_API_URL so production builds always target the deployed Express
 * backend under `/api` without duplicate `/api/api` segments or trailing slashes.
 * In local dev (`vite`), falls back to `/api` (proxied by vite.config.js).
 */
export const resolveApiBaseUrl = () => {
  const raw = (import.meta.env.VITE_API_URL || '').trim();

  if (!raw) {
    if (import.meta.env.DEV) {
      return '/api';
    }
    console.error(
      'TaskFlow configuration error: VITE_API_URL is not defined. Configure VITE_API_URL in Vercel Environment Variables to your deployed backend URL (e.g. https://your-backend.onrender.com/api) and redeploy.'
    );
    return '';
  }

  let normalized = raw.replace(/\/+$/, '');
  while (normalized.endsWith('/api/api')) {
    normalized = normalized.slice(0, -4);
  }
  if (!normalized.endsWith('/api')) {
    normalized = `${normalized}/api`;
  }
  return normalized;
};

const API_BASE_URL = resolveApiBaseUrl();

export const getStoredToken = () =>
  localStorage.getItem('taskflow_token') || sessionStorage.getItem('taskflow_token');

export const storeToken = (token, rememberMe = true) => {
  localStorage.removeItem('taskflow_token');
  sessionStorage.removeItem('taskflow_token');
  if (token) {
    if (rememberMe) {
      localStorage.setItem('taskflow_token', token);
    } else {
      sessionStorage.setItem('taskflow_token', token);
    }
  }
};

export const clearStoredToken = () => {
  localStorage.removeItem('taskflow_token');
  sessionStorage.removeItem('taskflow_token');
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
});

api.interceptors.request.use(
  (config) => {
    if (import.meta.env.PROD && !API_BASE_URL) {
      return Promise.reject(
        new Error(
          'Backend API URL is not configured (VITE_API_URL is missing). Set VITE_API_URL in Vercel Environment Variables to your Render backend URL and redeploy.'
        )
      );
    }

    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 405) {
      const err = new Error(
        'HTTP 405 Method Not Allowed: The API request hit a static frontend route instead of the Express backend. Verify VITE_API_URL in Vercel points to your deployed Render backend URL (not your Vercel URL) and redeploy.'
      );
      err.status = 405;
      return Promise.reject(err);
    }

    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred.';

    if (error.response?.status === 401 && getStoredToken()) {
      const requestUrl = error.config?.url || '';
      if (!requestUrl.includes('/auth/login')) {
        clearStoredToken();
        window.dispatchEvent(new CustomEvent('taskflow:unauthorized'));
      }
    }

    const err = new Error(message);
    err.status = error.response?.status;
    return Promise.reject(err);
  }
);

export default api;
