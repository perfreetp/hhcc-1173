import { create } from 'zustand';
import type { UserPreferences } from '@/types';
import { loadPreferences, savePreferences } from '@/utils';

interface AppState {
  preferences: UserPreferences;
  sidebarCollapsed: boolean;
  isLoading: boolean;
  globalError: string | null;
  toast: { message: string; type: 'success' | 'error' | 'info' | 'warning' } | null;
  
  setPreferences: (prefs: Partial<UserPreferences>) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setLoading: (loading: boolean) => void;
  setGlobalError: (error: string | null) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  hideToast: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  preferences: loadPreferences(),
  sidebarCollapsed: false,
  isLoading: false,
  globalError: null,
  toast: null,

  setPreferences: (prefs) => {
    savePreferences(prefs);
    set({ preferences: { ...get().preferences, ...prefs } });
  },

  toggleSidebar: () => {
    set({ sidebarCollapsed: !get().sidebarCollapsed });
  },

  setSidebarCollapsed: (collapsed) => {
    set({ sidebarCollapsed: collapsed });
  },

  setLoading: (loading) => {
    set({ isLoading: loading });
  },

  setGlobalError: (error) => {
    set({ globalError: error });
  },

  showToast: (message, type = 'info') => {
    set({ toast: { message, type } });
    setTimeout(() => {
      if (get().toast?.message === message) {
        set({ toast: null });
      }
    }, 4000);
  },

  hideToast: () => {
    set({ toast: null });
  },
}));
