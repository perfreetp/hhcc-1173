import { getDB } from './index';
import type { Task, TaskStatus, TaskType } from '@/types';

export async function getAllTasks(): Promise<Task[]> {
  const db = await getDB();
  const tasks = await db.getAllFromIndex('tasks', 'scheduledAt');
  return tasks.reverse();
}

export async function getTaskById(id: string): Promise<Task | undefined> {
  const db = await getDB();
  return db.get('tasks', id);
}

export async function getTasksBySiteId(siteId: string): Promise<Task[]> {
  const db = await getDB();
  const tasks = await db.getAllFromIndex('tasks', 'siteId', siteId);
  return tasks.sort((a, b) => b.scheduledAt.getTime() - a.scheduledAt.getTime());
}

export async function getTasksByStatus(status: TaskStatus): Promise<Task[]> {
  const db = await getDB();
  return db.getAllFromIndex('tasks', 'status', status);
}

export async function getPendingTasks(): Promise<Task[]> {
  const db = await getDB();
  const pending = await db.getAllFromIndex('tasks', 'status', 'pending');
  const running = await db.getAllFromIndex('tasks', 'status', 'running');
  return [...pending, ...running].sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
}

export async function getRecentTasks(limit: number = 20): Promise<Task[]> {
  const db = await getDB();
  const tasks = await db.getAllFromIndex('tasks', 'scheduledAt');
  return tasks.reverse().slice(0, limit);
}

export async function addTask(task: Task): Promise<string> {
  const db = await getDB();
  return db.add('tasks', task) as Promise<string>;
}

export async function updateTask(task: Task): Promise<string> {
  const db = await getDB();
  return db.put('tasks', task) as Promise<string>;
}

export async function updateTaskStatus(id: string, status: TaskStatus, errorMessage?: string): Promise<void> {
  const db = await getDB();
  const task = await db.get('tasks', id);
  if (task) {
    task.status = status;
    if (status === 'running') {
      task.startedAt = new Date();
    } else if (status === 'completed' || status === 'failed') {
      task.completedAt = new Date();
    }
    if (errorMessage) {
      task.errorMessage = errorMessage;
    }
    await db.put('tasks', task);
  }
}

export async function updateTaskProgress(id: string, progress: number): Promise<void> {
  const db = await getDB();
  const task = await db.get('tasks', id);
  if (task) {
    task.progress = progress;
    await db.put('tasks', task);
  }
}

export async function deleteTask(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('tasks', id);
}

export async function deleteTasksBySiteId(siteId: string): Promise<void> {
  const db = await getDB();
  const tasks = await db.getAllFromIndex('tasks', 'siteId', siteId);
  const tx = db.transaction('tasks', 'readwrite');
  for (const task of tasks) {
    await tx.store.delete(task.id);
  }
  await tx.done;
}

export async function getTasksCountByStatus(): Promise<Record<TaskStatus, number>> {
  const db = await getDB();
  const statuses: TaskStatus[] = ['pending', 'running', 'completed', 'failed', 'paused'];
  const counts: Record<TaskStatus, number> = {
    pending: 0,
    running: 0,
    completed: 0,
    failed: 0,
    paused: 0,
  };
  
  for (const status of statuses) {
    counts[status] = await db.countFromIndex('tasks', 'status', status);
  }
  
  return counts;
}

export async function getTasksByType(type: TaskType): Promise<Task[]> {
  const db = await getDB();
  return db.getAllFromIndex('tasks', 'type', type);
}
