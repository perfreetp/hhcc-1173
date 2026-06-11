import type { UserPreferences } from '@/types';

const PREFERENCES_KEY = 'web_archive_preferences';
const NOTIFICATION_SETTINGS_KEY = 'web_archive_notifications';
const VIEW_STATE_KEY = 'web_archive_view_state';

const defaultPreferences: UserPreferences = {
  theme: 'dark',
  defaultView: 'grid',
  autoRefresh: true,
  refreshInterval: 30000,
  notifications: {
    enabled: true,
    sound: false,
    browser: true,
  },
};

export function loadPreferences(): UserPreferences {
  try {
    const stored = localStorage.getItem(PREFERENCES_KEY);
    if (stored) {
      return { ...defaultPreferences, ...JSON.parse(stored) };
    }
  } catch (e) {
    console.error('Failed to load preferences:', e);
  }
  return defaultPreferences;
}

export function savePreferences(preferences: Partial<UserPreferences>): void {
  try {
    const current = loadPreferences();
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify({ ...current, ...preferences }));
  } catch (e) {
    console.error('Failed to save preferences:', e);
  }
}

export function clearPreferences(): void {
  localStorage.removeItem(PREFERENCES_KEY);
}

export function saveViewState(view: string, state: Record<string, unknown>): void {
  try {
    const allStates = JSON.parse(localStorage.getItem(VIEW_STATE_KEY) || '{}');
    allStates[view] = state;
    localStorage.setItem(VIEW_STATE_KEY, JSON.stringify(allStates));
  } catch (e) {
    console.error('Failed to save view state:', e);
  }
}

export function loadViewState<T = Record<string, unknown>>(view: string): T | null {
  try {
    const allStates = JSON.parse(localStorage.getItem(VIEW_STATE_KEY) || '{}');
    return allStates[view] || null;
  } catch (e) {
    console.error('Failed to load view state:', e);
    return null;
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  return false;
}

export function showNotification(title: string, options?: NotificationOptions): void {
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, {
        icon: '/favicon.svg',
        badge: '/favicon.svg',
        ...options,
      });
    } catch (e) {
      console.error('Failed to show notification:', e);
    }
  }
}

export function playNotificationSound(): void {
  try {
    const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
  } catch (e) {
    console.error('Failed to play notification sound:', e);
  }
}

export function validateUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.origin + parsed.pathname;
  } catch {
    return url;
  }
}

export function getDomainFromUrl(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

export function debounce<T extends (...args: unknown[]) => void>(func: T, wait: number): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function throttle<T extends (...args: unknown[]) => void>(func: T, limit: number): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

export function copyToClipboard(text: string): Promise<boolean> {
  return navigator.clipboard.writeText(text)
    .then(() => true)
    .catch(() => false);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    active: 'text-success',
    paused: 'text-warning',
    error: 'text-danger',
    pending: 'text-text-muted',
    running: 'text-primary',
    completed: 'text-success',
    failed: 'text-danger',
  };
  return colors[status] || 'text-text-secondary';
}

export function getStatusBgColor(status: string): string {
  const colors: Record<string, string> = {
    active: 'bg-success/20',
    paused: 'bg-warning/20',
    error: 'bg-danger/20',
    pending: 'bg-surface-hover',
    running: 'bg-primary/20',
    completed: 'bg-success/20',
    failed: 'bg-danger/20',
  };
  return colors[status] || 'bg-surface';
}

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    active: '运行中',
    paused: '已暂停',
    error: '错误',
    pending: '等待中',
    running: '执行中',
    completed: '已完成',
    failed: '失败',
    info: '信息',
    warning: '警告',
    critical: '严重',
  };
  return labels[status] || status;
}
