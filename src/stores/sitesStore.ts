import { create } from 'zustand';
import type { Site, SiteStatus, CrawlRule } from '@/types';
import {
  getAllSites,
  getSiteById,
  addSite,
  updateSite,
  deleteSite,
  updateSiteStatus,
  updateSiteLastCrawled,
  getAllTags,
  searchSites,
  getSitesByTag,
  getSitesByStatus,
} from '@/db';
import {
  getCrawlRuleBySiteId,
  addCrawlRule,
  updateCrawlRule,
} from '@/db';
import { generateId, createDefaultCrawlRule } from '@/utils';

interface SitesState {
  sites: Site[];
  currentSite: Site | null;
  currentRule: CrawlRule | null;
  allTags: string[];
  isLoading: boolean;
  error: string | null;

  loadSites: () => Promise<void>;
  loadSite: (id: string) => Promise<void>;
  loadSiteRule: (siteId: string) => Promise<void>;
  loadTags: () => Promise<void>;
  createSite: (data: Partial<Site>) => Promise<Site | null>;
  updateExistingSite: (id: string, data: Partial<Site>) => Promise<Site | null>;
  removeSite: (id: string) => Promise<boolean>;
  changeSiteStatus: (id: string, status: SiteStatus) => Promise<boolean>;
  updateLastCrawled: (id: string, lastCrawledAt: Date, nextCrawlAt?: Date) => Promise<boolean>;
  updateRule: (ruleId: string, data: Partial<CrawlRule>) => Promise<CrawlRule | null>;
  search: (query: string) => Promise<Site[]>;
  filterByTag: (tag: string) => Promise<Site[]>;
  filterByStatus: (status: SiteStatus) => Promise<Site[]>;
  batchImport: (sites: Partial<Site>[]) => Promise<{ success: number; failed: number }>;
  clearCurrent: () => void;
}

export const useSitesStore = create<SitesState>((set, get) => ({
  sites: [],
  currentSite: null,
  currentRule: null,
  allTags: [],
  isLoading: false,
  error: null,

  loadSites: async () => {
    set({ isLoading: true, error: null });
    try {
      const sites = await getAllSites();
      set({ sites, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadSite: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const site = await getSiteById(id);
      set({ currentSite: site || null, isLoading: false });
      if (site) {
        await get().loadSiteRule(id);
      }
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadSiteRule: async (siteId) => {
    try {
      const rule = await getCrawlRuleBySiteId(siteId);
      set({ currentRule: rule || null });
    } catch (error) {
      console.error('Failed to load rule:', error);
    }
  },

  loadTags: async () => {
    try {
      const tags = await getAllTags();
      set({ allTags: tags });
    } catch (error) {
      console.error('Failed to load tags:', error);
    }
  },

  createSite: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const now = new Date();
      const ruleId = generateId();
      const site: Site = {
        id: generateId(),
        name: data.name || '',
        url: data.url || '',
        tags: data.tags || [],
        description: data.description || '',
        status: data.status || 'active',
        createdAt: now,
        updatedAt: now,
        crawlRuleId: ruleId,
      };

      const rule = createDefaultCrawlRule(site.id);
      rule.id = ruleId;

      await addSite(site);
      await addCrawlRule(rule);

      const sites = await getAllSites();
      set({ sites, currentSite: site, currentRule: rule, isLoading: false });
      await get().loadTags();
      return site;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  updateExistingSite: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const existing = await getSiteById(id);
      if (!existing) {
        throw new Error('Site not found');
      }

      const updated: Site = {
        ...existing,
        ...data,
        updatedAt: new Date(),
      };

      await updateSite(updated);
      const sites = await getAllSites();
      set({ sites, currentSite: updated, isLoading: false });
      await get().loadTags();
      return updated;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  removeSite: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await deleteSite(id);
      const sites = await getAllSites();
      set({
        sites,
        currentSite: get().currentSite?.id === id ? null : get().currentSite,
        isLoading: false,
      });
      await get().loadTags();
      return true;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return false;
    }
  },

  changeSiteStatus: async (id, status) => {
    try {
      await updateSiteStatus(id, status);
      const sites = await getAllSites();
      set({ sites });
      if (get().currentSite?.id === id) {
        set({ currentSite: { ...get().currentSite, status } });
      }
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  updateLastCrawled: async (id, lastCrawledAt, nextCrawlAt) => {
    try {
      await updateSiteLastCrawled(id, lastCrawledAt, nextCrawlAt);
      const sites = await getAllSites();
      set({ sites });
      return true;
    } catch (error) {
      console.error('Failed to update last crawled:', error);
      return false;
    }
  },

  updateRule: async (ruleId, data) => {
    set({ isLoading: true, error: null });
    try {
      const existing = get().currentRule;
      if (!existing || existing.id !== ruleId) {
        throw new Error('Rule not found');
      }

      const updated: CrawlRule = {
        ...existing,
        ...data,
        updatedAt: new Date(),
      };

      await updateCrawlRule(updated);
      set({ currentRule: updated, isLoading: false });
      return updated;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  search: async (query) => {
    try {
      return await searchSites(query);
    } catch (error) {
      console.error('Search failed:', error);
      return [];
    }
  },

  filterByTag: async (tag) => {
    try {
      return await getSitesByTag(tag);
    } catch (error) {
      console.error('Filter by tag failed:', error);
      return [];
    }
  },

  filterByStatus: async (status) => {
    try {
      return await getSitesByStatus(status);
    } catch (error) {
      console.error('Filter by status failed:', error);
      return [];
    }
  },

  batchImport: async (sitesData) => {
    let success = 0;
    let failed = 0;

    for (const data of sitesData) {
      try {
        const result = await get().createSite(data);
        if (result) success++;
        else failed++;
      } catch {
        failed++;
      }
    }

    return { success, failed };
  },

  clearCurrent: () => {
    set({ currentSite: null, currentRule: null });
  },
}));
