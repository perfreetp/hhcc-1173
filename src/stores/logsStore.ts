import { create } from 'zustand';
import type { LogEntry, LogLevel } from '@/types';
import {
  getAllLogs,
  getLogsByTaskId,
  getLogsBySiteId,
  getLogsByLevel,
  getLogsByDateRange,
  addLog,
  deleteLog,
  clearOldLogs,
  getLogsCount,
  getErrorLogs,
  getDB,
} from '@/db';
import { exportToCSV, exportToJSON } from '@/utils';

interface LogsState {
  logs: LogEntry[];
  isLoading: boolean;
  error: string | null;
  stats: { total: number; errors: number; warnings: number; info: number; success: number };
  filters: {
    level?: LogLevel;
    siteId?: string;
    taskId?: string;
    dateRange?: { start: Date; end: Date };
  };

  loadLogs: (limit?: number) => Promise<void>;
  loadByTaskId: (taskId: string) => Promise<void>;
  loadBySiteId: (siteId: string, limit?: number) => Promise<void>;
  loadErrors: (siteId?: string, limit?: number) => Promise<void>;
  filterByLevel: (level: LogLevel, limit?: number) => Promise<void>;
  filterByDate: (start: Date, end: Date, siteId?: string) => Promise<void>;
  setFilters: (filters: Partial<LogsState['filters']>) => void;
  clearFilters: () => void;
  remove: (id: string) => Promise<boolean>;
  clearOld: (before: Date) => Promise<number>;
  clearLogs: () => Promise<boolean>;
  loadStats: (siteId?: string) => Promise<void>;
  exportLogs: (format: 'csv' | 'json') => void;
}

export const useLogsStore = create<LogsState>((set, get) => ({
  logs: [],
  isLoading: false,
  error: null,
  stats: { total: 0, errors: 0, warnings: 0, info: 0, success: 0 },
  filters: {},

  loadLogs: async (limit) => {
    set({ isLoading: true, error: null });
    try {
      const logs = await getAllLogs(limit);
      set({ logs, isLoading: false });
      await get().loadStats();
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadByTaskId: async (taskId) => {
    set({ isLoading: true, error: null });
    try {
      const logs = await getLogsByTaskId(taskId);
      set({ logs, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadBySiteId: async (siteId, limit) => {
    set({ isLoading: true, error: null });
    try {
      const logs = await getLogsBySiteId(siteId, limit);
      set({ logs, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadErrors: async (siteId, limit) => {
    set({ isLoading: true, error: null });
    try {
      const logs = await getErrorLogs(siteId, limit);
      set({ logs, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  filterByLevel: async (level, limit) => {
    set({ isLoading: true, error: null });
    try {
      const logs = await getLogsByLevel(level, limit);
      set({ logs, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  filterByDate: async (start, end, siteId) => {
    set({ isLoading: true, error: null });
    try {
      const logs = await getLogsByDateRange(start, end, siteId);
      set({ logs, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  setFilters: (filters) => {
    set({ filters: { ...get().filters, ...filters } });
  },

  clearFilters: () => {
    set({ filters: {} });
    get().loadLogs();
  },

  remove: async (id) => {
    try {
      await deleteLog(id);
      const logs = get().logs.filter(l => l.id !== id);
      set({ logs });
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  clearOld: async (before) => {
    try {
      const count = await clearOldLogs(before);
      const logs = get().logs.filter(l => l.timestamp >= before);
      set({ logs });
      await get().loadStats();
      return count;
    } catch (error) {
      set({ error: (error as Error).message });
      return 0;
    }
  },

  clearLogs: async () => {
    try {
      const db = await getDB();
      await db.clear('logs');
      set({ logs: [] });
      await get().loadStats();
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  loadStats: async (siteId) => {
    try {
      const stats = await getLogsCount(siteId);
      set({ stats });
    } catch (error) {
      console.error('Load log stats failed:', error);
    }
  },

  exportLogs: (format) => {
    const data = get().logs.map(log => ({
      id: log.id,
      taskId: log.taskId || '',
      siteId: log.siteId || '',
      level: log.level,
      message: log.message,
      timestamp: log.timestamp.toISOString(),
    }));

    const filename = `logs_${new Date().toISOString().slice(0, 10)}`;
    
    if (format === 'csv') {
      exportToCSV(data, filename);
    } else {
      exportToJSON(data, filename);
    }
  },
}));
