import { getDB } from './index';
import type { Alert, AlertLevel, AlertType } from '@/types';

export async function getAllAlerts(): Promise<Alert[]> {
  const db = await getDB();
  const alerts = await db.getAllFromIndex('alerts', 'createdAt');
  return alerts.reverse();
}

export async function getAlertById(id: string): Promise<Alert | undefined> {
  const db = await getDB();
  return db.get('alerts', id);
}

export async function getAlertsBySiteId(siteId: string, limit?: number): Promise<Alert[]> {
  const db = await getDB();
  const alerts = await db.getAllFromIndex('alerts', 'siteId', siteId);
  const sorted = alerts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return limit ? sorted.slice(0, limit) : sorted;
}

export async function getUnreadAlerts(siteId?: string): Promise<Alert[]> {
  const db = await getDB();
  let alerts: Alert[];
  if (siteId) {
    alerts = await db.getAllFromIndex('alerts', 'siteId', siteId);
  } else {
    alerts = await db.getAllFromIndex('alerts', 'isRead', 0 as unknown as IDBValidKey);
  }
  return alerts.filter(a => !a.isRead)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getAlertsByLevel(level: AlertLevel, siteId?: string): Promise<Alert[]> {
  const db = await getDB();
  let alerts: Alert[];
  if (siteId) {
    alerts = await db.getAllFromIndex('alerts', 'siteId', siteId);
    alerts = alerts.filter(a => a.level === level);
  } else {
    alerts = await db.getAllFromIndex('alerts', 'level', level);
  }
  return alerts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getAlertsByType(type: AlertType, siteId?: string): Promise<Alert[]> {
  const db = await getDB();
  let alerts: Alert[];
  if (siteId) {
    alerts = await db.getAllFromIndex('alerts', 'siteId', siteId);
    alerts = alerts.filter(a => a.type === type);
  } else {
    const allAlerts = await db.getAll('alerts');
    alerts = allAlerts.filter(a => a.type === type);
  }
  return alerts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function addAlert(alert: Alert): Promise<string> {
  const db = await getDB();
  return db.add('alerts', alert) as unknown as Promise<string>;
}

export async function updateAlert(alert: Alert): Promise<string> {
  const db = await getDB();
  return db.put('alerts', alert) as unknown as Promise<string>;
}

export async function markAlertRead(id: string, isRead: boolean = true): Promise<void> {
  const db = await getDB();
  const alert = await db.get('alerts', id);
  if (alert) {
    alert.isRead = isRead;
    await db.put('alerts', alert);
  }
}

export async function markAllAlertsRead(siteId?: string): Promise<void> {
  const db = await getDB();
  let alerts: Alert[];
  if (siteId) {
    alerts = await db.getAllFromIndex('alerts', 'siteId', siteId);
  } else {
    alerts = await db.getAllFromIndex('alerts', 'isRead', 0 as unknown as IDBValidKey);
  }
  const tx = db.transaction('alerts', 'readwrite');
  for (const alert of alerts) {
    if (!alert.isRead) {
      alert.isRead = true;
      await tx.store.put(alert);
    }
  }
  await tx.done;
}

export async function deleteAlert(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('alerts', id);
}

export async function getAlertsCount(siteId?: string): Promise<{ total: number; unread: number }> {
  const db = await getDB();
  let alerts: Alert[];
  if (siteId) {
    alerts = await db.getAllFromIndex('alerts', 'siteId', siteId);
  } else {
    alerts = await db.getAll('alerts');
  }
  return {
    total: alerts.length,
    unread: alerts.filter(a => !a.isRead).length,
  };
}

export async function getRecentAlerts(limit: number = 10): Promise<Alert[]> {
  const db = await getDB();
  const alerts = await db.getAllFromIndex('alerts', 'createdAt');
  return alerts.reverse().slice(0, limit);
}
