import axios from 'axios';
import { getAccessToken, getRefreshToken, saveAuth, clearAuth } from './auth';
import type { Tokens } from '@/types';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        clearAuth();
        window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        const { data } = await axios.post<{ success: boolean; data: Tokens }>(
          `${BASE_URL}/auth/refresh`,
          { refreshToken },
        );
        const tokens = data.data!;
        const user = JSON.parse(localStorage.getItem('gps_user') ?? '{}');
        saveAuth(user, tokens);
        original.headers.Authorization = `Bearer ${tokens.accessToken}`;
        return api(original);
      } catch {
        clearAuth();
        window.location.href = '/login';
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  },
);

export const authApi = {
  register: (data: { email: string; password: string; displayName: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  logout: (refreshToken: string) => api.post('/auth/logout', { refreshToken }),
};

export const usersApi = {
  getProfile: () => api.get('/users/me'),
  updateProfile: (data: { displayName?: string; avatarUrl?: string }) =>
    api.patch('/users/me', data),
  search: (q: string) => api.get('/users/search', { params: { q } }),
};

export const friendsApi = {
  list: () => api.get('/friendships'),
  pending: () => api.get('/friendships/pending'),
  send: (targetUserId: string) => api.post('/friendships/request', { targetUserId }),
  respond: (requestId: string, action: 'accept' | 'reject') =>
    api.patch(`/friendships/request/${requestId}`, { action }),
  remove: (friendshipId: string) => api.delete(`/friendships/${friendshipId}`),
};

export const locationsApi = {
  friends: () => api.get('/locations/friends'),
};
