import { create } from 'zustand';
import { saveAuth, clearAuth, getSavedUser, getAccessToken } from '@/lib/auth';
import { authApi } from '@/lib/api';
import type { User, Tokens } from '@/types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  init: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  init() {
    const user = getSavedUser();
    const token = getAccessToken();
    set({ user, isAuthenticated: !!token && !!user, isLoading: false });
  },

  async login(email, password) {
    const { data } = await authApi.login({ email, password });
    const { user, tokens } = data.data as { user: User; tokens: Tokens };
    saveAuth(user, tokens);
    set({ user, isAuthenticated: true });
  },

  async register(email, password, displayName) {
    const { data } = await authApi.register({ email, password, displayName });
    const { user, tokens } = data.data as { user: User; tokens: Tokens };
    saveAuth(user, tokens);
    set({ user, isAuthenticated: true });
  },

  async logout() {
    try {
      const refreshToken = localStorage.getItem('gps_refresh_token');
      if (refreshToken) await authApi.logout(refreshToken);
    } catch { /* ignore */ }
    clearAuth();
    set({ user: null, isAuthenticated: false });
  },
}));
