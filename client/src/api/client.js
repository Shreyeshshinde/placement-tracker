import axios from 'axios';

export const TOKEN_KEY = 'pt_token';
export const STATUSES = ['Applied', 'OA', 'Interview', 'Offer', 'Rejected'];

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A 401 on an authenticated request means the token is invalid or expired:
// tell AuthContext to log out. (A 401 from the login form itself is just a wrong password.)
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && err.config?.headers?.Authorization) {
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(err);
  }
);

// Server responses are { success, message, data }; return just data.
export const unwrap = (promise) => promise.then((res) => res.data.data);

// Turns an axios error into { message, fieldErrors: { field: message } }.
export function parseError(err) {
  const body = err?.response?.data;
  if (!err?.response) return { message: 'Cannot reach the server. Check your connection.', fieldErrors: {} };
  const fieldErrors = {};
  (body?.errors || []).forEach((e) => {
    if (e.field && !fieldErrors[e.field]) fieldErrors[e.field] = e.message;
  });
  return { message: body?.message || 'Something went wrong', fieldErrors };
}

export default api;
