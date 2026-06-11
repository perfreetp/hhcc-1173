import { openDB, IDBPDatabase } from 'idb';
import type { Site, CrawlRule, Task, Snapshot, Diff, Alert, LogEntry } from '@/types';

const DB_NAME = 'web-archive-db';
const DB_VERSION = 1;

export interface ArchiveDB {
  sites: Site;
  crawlRules: CrawlRule;
  tasks: Task;
  snapshots: Snapshot;
  diffs: Diff;
  alerts: Alert;
  logs: LogEntry;
}

let dbPromise: Promise<IDBPDatabase<ArchiveDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<ArchiveDB>> {
  if (dbPromise) return dbPromise;

  dbPromise = openDB<ArchiveDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('sites')) {
        const sitesStore = db.createObjectStore('sites', { keyPath: 'id' });
        sitesStore.createIndex('status', 'status');
        sitesStore.createIndex('createdAt', 'createdAt');
        sitesStore.createIndex('tags', 'tags', { multiEntry: true });
      }

      if (!db.objectStoreNames.contains('crawlRules')) {
        const rulesStore = db.createObjectStore('crawlRules', { keyPath: 'id' });
        rulesStore.createIndex('siteId', 'siteId');
        rulesStore.createIndex('frequency', 'frequency');
      }

      if (!db.objectStoreNames.contains('tasks')) {
        const tasksStore = db.createObjectStore('tasks', { keyPath: 'id' });
        tasksStore.createIndex('siteId', 'siteId');
        tasksStore.createIndex('status', 'status');
        tasksStore.createIndex('scheduledAt', 'scheduledAt');
        tasksStore.createIndex('type', 'type');
      }

      if (!db.objectStoreNames.contains('snapshots')) {
        const snapshotsStore = db.createObjectStore('snapshots', { keyPath: 'id' });
        snapshotsStore.createIndex('siteId', 'siteId');
        snapshotsStore.createIndex('taskId', 'taskId');
        snapshotsStore.createIndex('capturedAt', 'capturedAt');
      }

      if (!db.objectStoreNames.contains('diffs')) {
        const diffsStore = db.createObjectStore('diffs', { keyPath: 'id' });
        diffsStore.createIndex('siteId', 'siteId');
        diffsStore.createIndex('oldSnapshotId', 'oldSnapshotId');
        diffsStore.createIndex('newSnapshotId', 'newSnapshotId');
        diffsStore.createIndex('isImportant', 'isImportant');
        diffsStore.createIndex('createdAt', 'createdAt');
      }

      if (!db.objectStoreNames.contains('alerts')) {
        const alertsStore = db.createObjectStore('alerts', { keyPath: 'id' });
        alertsStore.createIndex('siteId', 'siteId');
        alertsStore.createIndex('diffId', 'diffId');
        alertsStore.createIndex('isRead', 'isRead');
        alertsStore.createIndex('level', 'level');
        alertsStore.createIndex('createdAt', 'createdAt');
      }

      if (!db.objectStoreNames.contains('logs')) {
        const logsStore = db.createObjectStore('logs', { keyPath: 'id' });
        logsStore.createIndex('taskId', 'taskId');
        logsStore.createIndex('siteId', 'siteId');
        logsStore.createIndex('level', 'level');
        logsStore.createIndex('timestamp', 'timestamp');
      }
    },
  });

  return dbPromise;
}

export async function clearDB(): Promise<void> {
  const db = await getDB();
  const stores = ['sites', 'crawlRules', 'tasks', 'snapshots', 'diffs', 'alerts', 'logs'] as const;
  for (const store of stores) {
    await db.clear(store);
  }
}

export async function closeDB(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
}

export * from './sites';
export * from './crawlRules';
export * from './tasks';
export * from './snapshots';
export * from './diffs';
export * from './alerts';
export * from './logs';
