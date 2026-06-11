import { create } from 'zustand';
import type { Task, TaskStatus } from '@/types';
import {
  getAllTasks,
  getTaskById,
  addTask,
  updateTask,
  updateTaskStatus,
  updateTaskProgress,
  deleteTask,
  getPendingTasks,
  getRecentTasks,
  getTasksCountByStatus,
} from '@/db';
import { getCrawlRuleBySiteId, getSiteById } from '@/db';
import {
  crawlSite,
  createCrawlTask,
  createLogEntry,
  createAlert,
  createDiff,
  getNextCrawlTime,
} from '@/utils';
import { computeTextDiff } from '@/utils';
import { addSnapshot, getLatestSnapshot, addLog, addAlert, addDiff } from '@/db';

interface TasksState {
  tasks: Task[];
  currentTask: Task | null;
  isLoading: boolean;
  error: string | null;
  stats: Record<TaskStatus, number>;

  loadTasks: () => Promise<void>;
  loadTask: (id: string) => Promise<void>;
  loadStats: () => Promise<void>;
  createTask: (siteId: string, type?: 'scheduled' | 'manual') => Promise<Task | null>;
  executeTask: (task: Task, onProgress?: (progress: number) => void) => Promise<boolean>;
  pauseTask: (id: string) => Promise<boolean>;
  resumeTask: (id: string) => Promise<boolean>;
  cancelTask: (id: string) => Promise<boolean>;
  runTaskNow: (taskId: string) => Promise<boolean>;
  runAllPending: () => Promise<void>;
  clearError: () => void;
}

export const useTasksStore = create<TasksState>((set, get) => ({
  tasks: [],
  currentTask: null,
  isLoading: false,
  error: null,
  stats: {
    pending: 0,
    running: 0,
    completed: 0,
    failed: 0,
    paused: 0,
  },

  loadTasks: async () => {
    set({ isLoading: true, error: null });
    try {
      const tasks = await getAllTasks();
      set({ tasks, isLoading: false });
      await get().loadStats();
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadTask: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const task = await getTaskById(id);
      set({ currentTask: task || null, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadStats: async () => {
    try {
      const stats = await getTasksCountByStatus();
      set({ stats });
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  },

  createTask: async (siteId, type = 'manual') => {
    set({ isLoading: true, error: null });
    try {
      const task = createCrawlTask(siteId, type);
      await addTask(task);
      const tasks = await getAllTasks();
      set({ tasks, isLoading: false });
      await get().loadStats();
      return task;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  executeTask: async (task, onProgress) => {
    set({ error: null });
    try {
      await updateTaskStatus(task.id, 'running');
      set({ currentTask: { ...task, status: 'running', startedAt: new Date() } });

      const site = await getSiteById(task.siteId);
      const rule = await getCrawlRuleBySiteId(task.siteId);

      if (!site || !rule) {
        throw new Error('Site or rule not found');
      }

      await addLog(createLogEntry(task.id, task.siteId, 'info', `开始采集 ${site.name}`));

      const totalSteps = 4;
      let currentStep = 0;

      const updateProgress = (step: number, detail: number) => {
        const progress = Math.min(99, Math.floor(((step - 1 + detail) / totalSteps) * 100));
        updateTaskProgress(task.id, progress);
        onProgress?.(progress);
      };

      currentStep = 1;
      updateProgress(currentStep, 0.5);

      const result = await crawlSite(site, rule, task);

      currentStep = 2;
      updateProgress(currentStep, 0.5);

      if (!result.success || !result.snapshot) {
        throw new Error(result.error || 'Crawl failed');
      }

      await addSnapshot(result.snapshot);
      await addLog(createLogEntry(task.id, task.siteId, 'info', '页面内容采集完成'));

      currentStep = 3;
      updateProgress(currentStep, 0.5);

      const previousSnapshot = await getLatestSnapshot(task.siteId);
      if (previousSnapshot && previousSnapshot.id !== result.snapshot.id) {
        const titleDiff = computeTextDiff(previousSnapshot.title, result.snapshot.title);
        const contentDiff = computeTextDiff(previousSnapshot.text, result.snapshot.text);

        const changes = [];
        if (titleDiff.similarity < 100) {
          changes.push({
            field: 'title',
            oldValue: previousSnapshot.title,
            newValue: result.snapshot.title,
            diffHtml: titleDiff.html,
          });
        }
        if (contentDiff.similarity < 100) {
          changes.push({
            field: 'content',
            oldValue: previousSnapshot.text.substring(0, 500),
            newValue: result.snapshot.text.substring(0, 500),
            diffHtml: contentDiff.html,
          });
        }

        if (changes.length > 0) {
          const diff = createDiff(
            task.siteId,
            previousSnapshot.id,
            result.snapshot.id,
            contentDiff.similarity < 100 ? 'content' : 'title',
            changes,
            Math.min(titleDiff.similarity, contentDiff.similarity)
          );
          await addDiff(diff);

          if (diff.isImportant) {
            const alert = createAlert(
              task.siteId,
              diff.id,
              'important_change',
              'warning',
              `${site.name} 检测到重要变化`
            );
            await addAlert(alert);
          } else {
            const alert = createAlert(
              task.siteId,
              diff.id,
              'change_detected',
              'info',
              `${site.name} 有内容更新`
            );
            await addAlert(alert);
          }

          await addLog(createLogEntry(task.id, task.siteId, 'info', `检测到 ${changes.length} 处变化`));
        } else {
          await addLog(createLogEntry(task.id, task.siteId, 'info', '内容无变化'));
        }
      }

      currentStep = 4;
      updateProgress(currentStep, 0.5);

      const nextCrawlAt = getNextCrawlTime(rule.intervalHours);
      
      const { updateSiteLastCrawled } = await import('@/db');
      await updateSiteLastCrawled(task.siteId, result.snapshot.capturedAt, nextCrawlAt);

      await updateTaskStatus(task.id, 'completed');
      await updateTaskProgress(task.id, 100);
      onProgress?.(100);

      await addLog(createLogEntry(task.id, task.siteId, 'info', '采集任务完成'));

      const tasks = await getAllTasks();
      set({ tasks });
      await get().loadStats();

      return true;
    } catch (error) {
      const errorMsg = (error as Error).message;
      await updateTaskStatus(task.id, 'failed', errorMsg);
      await addLog(createLogEntry(task.id, task.siteId, 'error', `采集失败: ${errorMsg}`));
      
      const alert = createAlert(task.siteId, undefined, 'crawl_error', 'critical', errorMsg);
      await addAlert(alert);

      set({ error: errorMsg });
      const tasks = await getAllTasks();
      set({ tasks });
      await get().loadStats();
      return false;
    }
  },

  pauseTask: async (id) => {
    try {
      await updateTaskStatus(id, 'paused');
      const tasks = await getAllTasks();
      set({ tasks });
      await get().loadStats();
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  resumeTask: async (id) => {
    try {
      const task = await getTaskById(id);
      if (task) {
        await updateTaskStatus(id, 'pending');
        const tasks = await getAllTasks();
        set({ tasks });
        await get().loadStats();
        return true;
      }
      return false;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  cancelTask: async (id) => {
    try {
      await deleteTask(id);
      const tasks = await getAllTasks();
      set({ tasks, currentTask: get().currentTask?.id === id ? null : get().currentTask });
      await get().loadStats();
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  runTaskNow: async (taskId) => {
    const task = await getTaskById(taskId);
    if (!task) return false;
    
    return get().executeTask(task);
  },

  runAllPending: async () => {
    const pending = await getPendingTasks();
    for (const task of pending) {
      if (task.status === 'pending') {
        await get().executeTask(task);
      }
    }
  },

  clearError: () => set({ error: null }),
}));
