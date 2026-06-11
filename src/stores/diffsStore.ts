import { create } from 'zustand';
import type { Diff, DiffType } from '@/types';
import {
  getAllDiffs,
  getDiffById,
  getDiffsBySiteId,
  getImportantDiffs,
  getDiffsByType,
  getDiffsByDateRange,
  getDiffBySnapshots,
  addDiff,
  updateDiff,
  markDiffImportant,
  deleteDiff,
  getDiffsCount,
  getImportantDiffsCount,
} from '@/db';

interface DiffsState {
  diffs: Diff[];
  currentDiff: Diff | null;
  isLoading: boolean;
  error: string | null;
  totalCount: number;
  importantCount: number;

  loadDiffs: (siteId?: string) => Promise<void>;
  loadDiff: (id: string) => Promise<void>;
  loadImportant: (siteId?: string) => Promise<void>;
  filterByType: (siteId: string, type: DiffType) => Promise<Diff[]>;
  filterByDateRange: (siteId: string, start: Date, end: Date) => Promise<Diff[]>;
  findBySnapshots: (oldId: string, newId: string) => Promise<Diff | undefined>;
  markImportant: (id: string, isImportant: boolean, note?: string) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  loadStats: (siteId?: string) => Promise<void>;
  clearCurrent: () => void;
}

export const useDiffsStore = create<DiffsState>((set, get) => ({
  diffs: [],
  currentDiff: null,
  isLoading: false,
  error: null,
  totalCount: 0,
  importantCount: 0,

  loadDiffs: async (siteId) => {
    set({ isLoading: true, error: null });
    try {
      let diffs: Diff[];
      if (siteId) {
        diffs = await getDiffsBySiteId(siteId);
      } else {
        diffs = await getAllDiffs();
      }
      set({ diffs, isLoading: false });
      await get().loadStats(siteId);
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadDiff: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const diff = await getDiffById(id);
      set({ currentDiff: diff || null, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadImportant: async (siteId) => {
    set({ isLoading: true, error: null });
    try {
      const diffs = await getImportantDiffs(siteId);
      set({ diffs, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  filterByType: async (siteId, type) => {
    try {
      return await getDiffsByType(siteId, type);
    } catch (error) {
      console.error('Filter diffs by type failed:', error);
      return [];
    }
  },

  filterByDateRange: async (siteId, start, end) => {
    try {
      return await getDiffsByDateRange(siteId, start, end);
    } catch (error) {
      console.error('Filter diffs by date failed:', error);
      return [];
    }
  },

  findBySnapshots: async (oldId, newId) => {
    try {
      return await getDiffBySnapshots(oldId, newId);
    } catch (error) {
      console.error('Find diff by snapshots failed:', error);
      return undefined;
    }
  },

  markImportant: async (id, isImportant, note) => {
    try {
      await markDiffImportant(id, isImportant, note);
      const diffs = get().diffs.map(d =>
        d.id === id ? { ...d, isImportant, note: note ?? d.note } : d
      );
      set({
        diffs,
        currentDiff: get().currentDiff?.id === id
          ? { ...get().currentDiff, isImportant, note: note ?? get().currentDiff.note }
          : get().currentDiff,
        importantCount: isImportant
          ? get().importantCount + 1
          : get().importantCount - 1,
      });
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  remove: async (id) => {
    try {
      const diff = get().diffs.find(d => d.id === id);
      await deleteDiff(id);
      const diffs = get().diffs.filter(d => d.id !== id);
      set({
        diffs,
        currentDiff: get().currentDiff?.id === id ? null : get().currentDiff,
        totalCount: get().totalCount - 1,
        importantCount: diff?.isImportant ? get().importantCount - 1 : get().importantCount,
      });
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  loadStats: async (siteId) => {
    try {
      const [total, important] = await Promise.all([
        getDiffsCount(siteId),
        getImportantDiffsCount(siteId),
      ]);
      set({ totalCount: total, importantCount: important });
    } catch (error) {
      console.error('Load diff stats failed:', error);
    }
  },

  clearCurrent: () => {
    set({ currentDiff: null });
  },
}));
