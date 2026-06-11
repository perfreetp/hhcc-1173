import { create } from 'zustand';
import type { Snapshot } from '@/types';
import {
  getAllSnapshots,
  getSnapshotById,
  getSnapshotsBySiteId,
  getLatestSnapshot,
  getSnapshotsByDateRange,
  searchSnapshots,
  addSnapshot,
  deleteSnapshot,
  getSnapshotsCount,
  getSnapshotDates,
} from '@/db';

interface SnapshotsState {
  snapshots: Snapshot[];
  currentSnapshot: Snapshot | null;
  compareSnapshot: Snapshot | null;
  isLoading: boolean;
  error: string | null;
  totalCount: number;

  loadSnapshots: (siteId?: string) => Promise<void>;
  loadSnapshot: (id: string) => Promise<void>;
  loadLatest: (siteId: string) => Promise<void>;
  setCompare: (snapshot: Snapshot | null) => void;
  filterByDateRange: (siteId: string, start: Date, end: Date) => Promise<Snapshot[]>;
  search: (siteId: string, query: string) => Promise<Snapshot[]>;
  remove: (id: string) => Promise<boolean>;
  getDates: (siteId: string) => Promise<Date[]>;
  loadCount: (siteId?: string) => Promise<void>;
  clearCurrent: () => void;
}

export const useSnapshotsStore = create<SnapshotsState>((set, get) => ({
  snapshots: [],
  currentSnapshot: null,
  compareSnapshot: null,
  isLoading: false,
  error: null,
  totalCount: 0,

  loadSnapshots: async (siteId) => {
    set({ isLoading: true, error: null });
    try {
      let snapshots: Snapshot[];
      if (siteId) {
        snapshots = await getSnapshotsBySiteId(siteId);
      } else {
        snapshots = await getAllSnapshots();
      }
      set({ snapshots, isLoading: false });
      await get().loadCount(siteId);
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadSnapshot: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const snapshot = await getSnapshotById(id);
      set({ currentSnapshot: snapshot || null, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadLatest: async (siteId) => {
    set({ isLoading: true, error: null });
    try {
      const snapshot = await getLatestSnapshot(siteId);
      set({ currentSnapshot: snapshot || null, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  setCompare: (snapshot) => {
    set({ compareSnapshot: snapshot });
  },

  filterByDateRange: async (siteId, start, end) => {
    try {
      return await getSnapshotsByDateRange(siteId, start, end);
    } catch (error) {
      console.error('Filter snapshots failed:', error);
      return [];
    }
  },

  search: async (siteId, query) => {
    try {
      return await searchSnapshots(siteId, query);
    } catch (error) {
      console.error('Search snapshots failed:', error);
      return [];
    }
  },

  remove: async (id) => {
    try {
      await deleteSnapshot(id);
      const snapshots = get().snapshots.filter(s => s.id !== id);
      set({
        snapshots,
        currentSnapshot: get().currentSnapshot?.id === id ? null : get().currentSnapshot,
        totalCount: get().totalCount - 1,
      });
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  getDates: async (siteId) => {
    try {
      return await getSnapshotDates(siteId);
    } catch (error) {
      console.error('Get snapshot dates failed:', error);
      return [];
    }
  },

  loadCount: async (siteId) => {
    try {
      const count = await getSnapshotsCount(siteId);
      set({ totalCount: count });
    } catch (error) {
      console.error('Get snapshots count failed:', error);
    }
  },

  clearCurrent: () => {
    set({ currentSnapshot: null, compareSnapshot: null });
  },
}));
