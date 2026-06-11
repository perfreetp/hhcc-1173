import { getDB } from './index';
import type { LogEntry, LogLevel } from '@/types';

export async function getAllLogs(limit?: number): Promise<LogEntry[]> {
  const db = await getDB();
  const logs = await db.getAllFromIndex('logs', 'timestamp');
  const reversed = logs.reverse();
  return limit ? reversed.slice(0, limit) : reversed;
}

export async function getLogsByTaskId(taskId: string): Promise<LogEntry[]> {
  const db = await getDB();
  const logs = await db.getAllFromIndex('logs', 'taskId', taskId);
  return logs.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

export async function getLogsBySiteId(siteId: string, limit?: number): Promise<LogEntry[]> {
  const db = await getDB();
  const logs = await db.getAllFromIndex('logs', 'siteId', siteId);
  const sorted = logs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  return limit ? sorted.slice(0, limit) : sorted;
}

export async function getLogsByLevel(level: LogLevel, limit?: number): Promise<LogEntry[]> {
  const db = await getDB();
  const logs = await db.getAllFromIndex('logs', 'level', level);
  const sorted = logs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  return limit ? sorted.slice(0, limit) : sorted;
}

export async function getLogsByDateRange(start: Date, end: Date, siteId?: string): Promise<LogEntry[]> {
  const db = await getDB();
  let logs: LogEntry[];
  if (siteId) {
    logs = await db.getAllFromIndex('logs', 'siteId', siteId);
  } else {
    logs = await db.getAll('logs');
  }
  return logs.filter(l => l.timestamp >= start && l.timestamp <= end)
    .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

export async function addLog(log: LogEntry): Promise<string> {
  const db = await getDB();
  return db.add('logs', log) as Promise<string>;
}

export async function addLogs(logs: LogEntry[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('logs', 'readwrite');
  for (const log of logs) {
    await tx.store.add(log);
  }
  await tx.done;
}

export async function deleteLog(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('logs', id);
}

export async function deleteLogsByTaskId(taskId: string): Promise<void> {
  const db = await getDB();
  const logs = await db.getAllFromIndex('logs', 'taskId', taskId);
  const tx = db.transaction('logs', 'readwrite');
  for (const log of logs) {
    await tx.store.delete(log.id);
  }
  await tx.done;
}

export async function clearOldLogs(before: Date): Promise<number> {
  const db = await getDB();
  const allLogs = await db.getAll('logs');
  const oldLogs = allLogs.filter(l => l.timestamp < before);
  const tx = db.transaction('logs', 'readwrite');
  for (const log of oldLogs) {
    await tx.store.delete(log.id);
  }
  await tx.done;
  return oldLogs.length;
}

export async function getLogsCount(siteId?: string): Promise<{ total: number; errors: number; warnings: number; info: number; success: number }> {
  const db = await getDB();
  let logs: LogEntry[];
  if (siteId) {
    logs = await db.getAllFromIndex('logs', 'siteId', siteId);
  } else {
    logs = await db.getAll('logs');
  }
  return {
    total: logs.length,
    errors: logs.filter(l => l.level === 'error').length,
    warnings: logs.filter(l => l.level === 'warning' || l.level === 'warn').length,
    info: logs.filter(l => l.level === 'info' || l.level === 'debug').length,
    success: logs.filter(l => l.level === 'success').length,
  };
}

export async function getErrorLogs(siteId?: string, limit?: number): Promise<LogEntry[]> {
  const db = await getDB();
  let logs: LogEntry[];
  if (siteId) {
    logs = await db.getAllFromIndex('logs', 'siteId', siteId);
    logs = logs.filter(l => l.level === 'error');
  } else {
    logs = await db.getAllFromIndex('logs', 'level', 'error');
  }
  const sorted = logs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  return limit ? sorted.slice(0, limit) : sorted;
}
