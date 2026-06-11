import { create } from 'zustand';
import type { Alert, AlertLevel } from '@/types';
import {
  getAllAlerts,
  getUnreadAlerts,
  getAlertsByLevel,
  markAlertRead,
  markAllAlertsRead,
  deleteAlert,
  getRecentAlerts,
  getAlertsCount,
} from '@/db';

interface AlertsState {
  alerts: Alert[];
  unreadCount: number;
  totalCount: number;
  isLoading: boolean;
  error: string | null;

  loadAlerts: () => Promise<void>;
  loadUnread: () => Promise<void>;
  loadStats: () => Promise<void>;
  filterByLevel: (level: AlertLevel) => Promise<Alert[]>;
  markRead: (id: string) => Promise<boolean>;
  markAllRead: (siteId?: string) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  getRecent: (limit?: number) => Promise<Alert[]>;
}

export const useAlertsStore = create<AlertsState>((set, get) => ({
  alerts: [],
  unreadCount: 0,
  totalCount: 0,
  isLoading: false,
  error: null,

  loadAlerts: async () => {
    set({ isLoading: true, error: null });
    try {
      const alerts = await getAllAlerts();
      set({ alerts, isLoading: false });
      await get().loadStats();
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadUnread: async () => {
    try {
      const unread = await getUnreadAlerts();
      set({ alerts: unread });
      await get().loadStats();
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  loadStats: async () => {
    try {
      const counts = await getAlertsCount();
      set({ unreadCount: counts.unread, totalCount: counts.total });
    } catch (error) {
      console.error('Failed to load alert stats:', error);
    }
  },

  filterByLevel: async (level) => {
    try {
      return await getAlertsByLevel(level);
    } catch (error) {
      console.error('Filter alerts failed:', error);
      return [];
    }
  },

  markRead: async (id) => {
    try {
      await markAlertRead(id, true);
      const alerts = get().alerts.map(a =>
        a.id === id ? { ...a, isRead: true } : a
      );
      set({ alerts, unreadCount: get().unreadCount - 1 });
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  markAllRead: async (siteId) => {
    try {
      await markAllAlertsRead(siteId);
      const alerts = get().alerts.map(a => ({ ...a, isRead: true }));
      set({ alerts, unreadCount: 0 });
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  remove: async (id) => {
    try {
      await deleteAlert(id);
      const alerts = get().alerts.filter(a => a.id !== id);
      const alert = get().alerts.find(a => a.id === id);
      set({
        alerts,
        unreadCount: alert?.isRead ? get().unreadCount : get().unreadCount - 1,
      });
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  getRecent: async (limit = 10) => {
    try {
      return await getRecentAlerts(limit);
    } catch (error) {
      console.error('Get recent alerts failed:', error);
      return [];
    }
  },
}));
