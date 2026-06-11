import { getDB } from './index';
import type { Diff, DiffType } from '@/types';

export async function getAllDiffs(): Promise<Diff[]> {
  const db = await getDB();
  const diffs = await db.getAllFromIndex('diffs', 'createdAt');
  return diffs.reverse();
}

export async function getDiffById(id: string): Promise<Diff | undefined> {
  const db = await getDB();
  return db.get('diffs', id);
}

export async function getDiffsBySiteId(siteId: string, limit?: number): Promise<Diff[]> {
  const db = await getDB();
  const diffs = await db.getAllFromIndex('diffs', 'siteId', siteId);
  const sorted = diffs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return limit ? sorted.slice(0, limit) : sorted;
}

export async function getImportantDiffs(siteId?: string): Promise<Diff[]> {
  const db = await getDB();
  let diffs: Diff[];
  if (siteId) {
    diffs = await db.getAllFromIndex('diffs', 'siteId', siteId);
  } else {
    diffs = await db.getAll('diffs');
  }
  return diffs.filter(d => d.isImportant)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getDiffsByType(siteId: string, diffType: DiffType): Promise<Diff[]> {
  const db = await getDB();
  const diffs = await db.getAllFromIndex('diffs', 'siteId', siteId);
  return diffs.filter(d => d.diffType === diffType)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getDiffsByDateRange(siteId: string, start: Date, end: Date): Promise<Diff[]> {
  const db = await getDB();
  const diffs = await db.getAllFromIndex('diffs', 'siteId', siteId);
  return diffs.filter(d => d.createdAt >= start && d.createdAt <= end)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

export async function getDiffBySnapshots(oldSnapshotId: string, newSnapshotId: string): Promise<Diff | undefined> {
  const db = await getDB();
  const diffs = await db.getAllFromIndex('diffs', 'oldSnapshotId', oldSnapshotId);
  return diffs.find(d => d.newSnapshotId === newSnapshotId);
}

export async function addDiff(diff: Diff): Promise<string> {
  const db = await getDB();
  return db.add('diffs', diff) as Promise<string>;
}

export async function updateDiff(diff: Diff): Promise<string> {
  const db = await getDB();
  return db.put('diffs', diff) as Promise<string>;
}

export async function markDiffImportant(id: string, isImportant: boolean, note?: string): Promise<void> {
  const db = await getDB();
  const diff = await db.get('diffs', id);
  if (diff) {
    diff.isImportant = isImportant;
    if (note !== undefined) {
      diff.note = note;
    }
    await db.put('diffs', diff);
  }
}

export async function deleteDiff(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('diffs', id);
}

export async function getDiffsCount(siteId?: string): Promise<number> {
  const db = await getDB();
  if (siteId) {
    return db.countFromIndex('diffs', 'siteId', siteId);
  }
  return db.count('diffs');
}

export async function getImportantDiffsCount(siteId?: string): Promise<number> {
  const db = await getDB();
  if (siteId) {
    const diffs = await db.getAllFromIndex('diffs', 'siteId', siteId);
    return diffs.filter(d => d.isImportant).length;
  }
  const diffs = await db.getAllFromIndex('diffs', 'isImportant', 1 as unknown as IDBValidKey);
  return diffs.length;
}
