import { getDB } from './index';
import type { Site, SiteStatus } from '@/types';

export async function getAllSites(): Promise<Site[]> {
  const db = await getDB();
  const sites = await db.getAllFromIndex('sites', 'createdAt');
  return sites.reverse();
}

export async function getSiteById(id: string): Promise<Site | undefined> {
  const db = await getDB();
  return db.get('sites', id);
}

export async function getSitesByStatus(status: SiteStatus): Promise<Site[]> {
  const db = await getDB();
  return db.getAllFromIndex('sites', 'status', status);
}

export async function getSitesByTag(tag: string): Promise<Site[]> {
  const db = await getDB();
  const allSites = await db.getAll('sites');
  return allSites.filter(site => site.tags.includes(tag));
}

export async function searchSites(query: string): Promise<Site[]> {
  const db = await getDB();
  const allSites = await db.getAll('sites');
  const lowerQuery = query.toLowerCase();
  return allSites.filter(
    site =>
      site.name.toLowerCase().includes(lowerQuery) ||
      site.url.toLowerCase().includes(lowerQuery) ||
      site.description.toLowerCase().includes(lowerQuery) ||
      site.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
  );
}

export async function addSite(site: Site): Promise<string> {
  const db = await getDB();
  return db.add('sites', site) as unknown as Promise<string>;
}

export async function updateSite(site: Site): Promise<string> {
  const db = await getDB();
  return db.put('sites', site) as unknown as Promise<string>;
}

export async function deleteSite(id: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['sites', 'crawlRules', 'tasks', 'snapshots', 'diffs', 'alerts', 'logs'], 'readwrite');
  
  await tx.objectStore('sites').delete(id);
  
  const rules = await tx.objectStore('crawlRules').index('siteId').getAll(id);
  for (const rule of rules) {
    await tx.objectStore('crawlRules').delete(rule.id);
  }
  
  const tasks = await tx.objectStore('tasks').index('siteId').getAll(id);
  for (const task of tasks) {
    await tx.objectStore('tasks').delete(task.id);
  }
  
  const snapshots = await tx.objectStore('snapshots').index('siteId').getAll(id);
  for (const snapshot of snapshots) {
    await tx.objectStore('snapshots').delete(snapshot.id);
  }
  
  const diffs = await tx.objectStore('diffs').index('siteId').getAll(id);
  for (const diff of diffs) {
    await tx.objectStore('diffs').delete(diff.id);
  }
  
  const alerts = await tx.objectStore('alerts').index('siteId').getAll(id);
  for (const alert of alerts) {
    await tx.objectStore('alerts').delete(alert.id);
  }
  
  const logs = await tx.objectStore('logs').index('siteId').getAll(id);
  for (const log of logs) {
    await tx.objectStore('logs').delete(log.id);
  }
  
  await tx.done;
}

export async function updateSiteStatus(id: string, status: SiteStatus): Promise<void> {
  const db = await getDB();
  const site = await db.get('sites', id);
  if (site) {
    site.status = status;
    site.updatedAt = new Date();
    await db.put('sites', site);
  }
}

export async function updateSiteLastCrawled(id: string, lastCrawledAt: Date, nextCrawlAt?: Date): Promise<void> {
  const db = await getDB();
  const site = await db.get('sites', id);
  if (site) {
    site.lastCrawledAt = lastCrawledAt;
    if (nextCrawlAt) {
      site.nextCrawlAt = nextCrawlAt;
    }
    site.updatedAt = new Date();
    await db.put('sites', site);
  }
}

export async function getAllTags(): Promise<string[]> {
  const db = await getDB();
  const allSites = await db.getAll('sites');
  const tagSet = new Set<string>();
  allSites.forEach(site => {
    site.tags.forEach(tag => tagSet.add(tag));
  });
  return Array.from(tagSet).sort();
}

export async function getSitesCount(): Promise<number> {
  const db = await getDB();
  return db.count('sites');
}
