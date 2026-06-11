import { getDB } from './index';
import type { Snapshot } from '@/types';

export async function getAllSnapshots(): Promise<Snapshot[]> {
  const db = await getDB();
  const snapshots = await db.getAllFromIndex('snapshots', 'capturedAt');
  return snapshots.reverse();
}

export async function getSnapshotById(id: string): Promise<Snapshot | undefined> {
  const db = await getDB();
  return db.get('snapshots', id);
}

export async function getSnapshotsBySiteId(siteId: string, limit?: number): Promise<Snapshot[]> {
  const db = await getDB();
  const snapshots = await db.getAllFromIndex('snapshots', 'siteId', siteId);
  const sorted = snapshots.sort((a, b) => b.capturedAt.getTime() - a.capturedAt.getTime());
  return limit ? sorted.slice(0, limit) : sorted;
}

export async function getSnapshotsByTaskId(taskId: string): Promise<Snapshot[]> {
  const db = await getDB();
  return db.getAllFromIndex('snapshots', 'taskId', taskId);
}

export async function getLatestSnapshot(siteId: string): Promise<Snapshot | undefined> {
  const db = await getDB();
  const snapshots = await db.getAllFromIndex('snapshots', 'siteId', siteId);
  return snapshots.sort((a, b) => b.capturedAt.getTime() - a.capturedAt.getTime())[0];
}

export async function getPreviousSnapshot(siteId: string, beforeDate: Date): Promise<Snapshot | undefined> {
  const db = await getDB();
  const snapshots = await db.getAllFromIndex('snapshots', 'siteId', siteId);
  return snapshots
    .filter(s => s.capturedAt < beforeDate)
    .sort((a, b) => b.capturedAt.getTime() - a.capturedAt.getTime())[0];
}

export async function getSnapshotsByDateRange(siteId: string, start: Date, end: Date): Promise<Snapshot[]> {
  const db = await getDB();
  const snapshots = await db.getAllFromIndex('snapshots', 'siteId', siteId);
  return snapshots.filter(s => s.capturedAt >= start && s.capturedAt <= end)
    .sort((a, b) => a.capturedAt.getTime() - b.capturedAt.getTime());
}

export async function searchSnapshots(siteId: string, query: string): Promise<Snapshot[]> {
  const db = await getDB();
  const snapshots = await db.getAllFromIndex('snapshots', 'siteId', siteId);
  const lowerQuery = query.toLowerCase();
  return snapshots.filter(
    s =>
      s.title.toLowerCase().includes(lowerQuery) ||
      s.text.toLowerCase().includes(lowerQuery) ||
      s.url.toLowerCase().includes(lowerQuery)
  ).sort((a, b) => b.capturedAt.getTime() - a.capturedAt.getTime());
}

export async function addSnapshot(snapshot: Snapshot): Promise<string> {
  const db = await getDB();
  return db.add('snapshots', snapshot) as Promise<string>;
}

export async function updateSnapshot(snapshot: Snapshot): Promise<string> {
  const db = await getDB();
  return db.put('snapshots', snapshot) as Promise<string>;
}

export async function deleteSnapshot(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('snapshots', id);
}

export async function getSnapshotsCount(siteId?: string): Promise<number> {
  const db = await getDB();
  if (siteId) {
    return db.countFromIndex('snapshots', 'siteId', siteId);
  }
  return db.count('snapshots');
}

export async function getSnapshotDates(siteId: string): Promise<Date[]> {
  const db = await getDB();
  const snapshots = await db.getAllFromIndex('snapshots', 'siteId', siteId);
  return snapshots.map(s => s.capturedAt).sort((a, b) => b.getTime() - a.getTime());
}
