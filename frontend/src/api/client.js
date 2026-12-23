import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const TOKEN_KEYS = ['cp_access_token', 'cp_refresh_token', 'cp_user'];

export function getAuthItem(key) {
  return localStorage.getItem(key) || sessionStorage.getItem(key);
}

export function setAuthSession({ accessToken, refreshToken, user }, rememberMe = false) {
  clearAuthSession();
  const store = rememberMe ? localStorage : sessionStorage;
  store.setItem('cp_access_token', accessToken);
  if (refreshToken) store.setItem('cp_refresh_token', refreshToken);
  store.setItem('cp_user', JSON.stringify(user));
  localStorage.setItem('cp_remember_me', rememberMe ? 'true' : 'false');
}

export function updateStoredUser(user) {
  const store = localStorage.getItem('cp_access_token') ? localStorage : sessionStorage;
  store.setItem('cp_user', JSON.stringify(user));
}

export function clearAuthSession() {
  TOKEN_KEYS.forEach((k) => {
    localStorage.removeItem(k);
    sessionStorage.removeItem(k);
  });
  localStorage.removeItem('cp_remember_me');
}

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getAuthItem('cp_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let pendingQueue = [];

const flushQueue = (error, token = null) => {
  pendingQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  pendingQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isAuthCall =
      original.url?.includes('/auth/login') ||
      original.url?.includes('/auth/register') ||
      original.url?.includes('/auth/google') ||
      original.url?.includes('/auth/refresh');

    if (error.response?.status === 401 && !original._retry && !isAuthCall) {
      const refreshToken = getAuthItem('cp_refresh_token');
      if (!refreshToken) {
        clearAuthSession();
        window.dispatchEvent(new Event('cp-session-expired'));
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((newToken) => {
          original.headers.Authorization = `Bearer ${newToken}`;
          return api(original);
        });
      }

      original._retry = true;
      isRefreshing = true;
      try {
        const res = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
        const remember = Boolean(localStorage.getItem('cp_refresh_token'));
        setAuthSession(res.data, remember);
        flushQueue(null, res.data.accessToken);
        original.headers.Authorization = `Bearer ${res.data.accessToken}`;
        return api(original);
      } catch (refreshErr) {
        flushQueue(refreshErr, null);
        clearAuthSession();
        window.dispatchEvent(new Event('cp-session-expired'));
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

export const extractError = (err, fallback = 'Something went wrong. Please try again.') =>
  err?.response?.data?.message || err?.message || fallback;

export async function downloadCsv(url, filename) {
  const res = await api.get(url, { responseType: 'blob' });
  const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

export default api;
