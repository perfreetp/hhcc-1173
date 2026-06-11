import { getDB } from './index';
import type { CrawlRule } from '@/types';

export async function getAllCrawlRules(): Promise<CrawlRule[]> {
  const db = await getDB();
  return db.getAll('crawlRules');
}

export async function getCrawlRuleById(id: string): Promise<CrawlRule | undefined> {
  const db = await getDB();
  return db.get('crawlRules', id);
}

export async function getCrawlRuleBySiteId(siteId: string): Promise<CrawlRule | undefined> {
  const db = await getDB();
  const rules = await db.getAllFromIndex('crawlRules', 'siteId', siteId);
  return rules[0];
}

export async function addCrawlRule(rule: CrawlRule): Promise<string> {
  const db = await getDB();
  return db.add('crawlRules', rule) as Promise<string>;
}

export async function updateCrawlRule(rule: CrawlRule): Promise<string> {
  const db = await getDB();
  rule.updatedAt = new Date();
  return db.put('crawlRules', rule) as Promise<string>;
}

export async function deleteCrawlRule(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('crawlRules', id);
}

export async function deleteCrawlRulesBySiteId(siteId: string): Promise<void> {
  const db = await getDB();
  const rules = await db.getAllFromIndex('crawlRules', 'siteId', siteId);
  const tx = db.transaction('crawlRules', 'readwrite');
  for (const rule of rules) {
    await tx.store.delete(rule.id);
  }
  await tx.done;
}
