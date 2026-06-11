import { format, formatDistance, formatRelative, parseISO, isToday, isYesterday, differenceInHours, differenceInDays, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export function formatDate(date: Date | string, formatStr: string = 'yyyy-MM-dd HH:mm:ss'): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, formatStr, { locale: zhCN });
}

export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return formatRelative(d, new Date(), { locale: zhCN });
}

export function formatTimeAgo(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  const now = new Date();
  const hours = differenceInHours(now, d);
  
  if (hours < 1) {
    return '刚刚';
  }
  
  return formatDistance(d, now, { addSuffix: true, locale: zhCN });
}

export function formatDateLabel(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  
  if (isToday(d)) {
    return `今天 ${format(d, 'HH:mm')}`;
  }
  if (isYesterday(d)) {
    return `昨天 ${format(d, 'HH:mm')}`;
  }
  return format(d, 'MM月dd日 HH:mm', { locale: zhCN });
}

export function isWithinLastHours(date: Date, hours: number): boolean {
  return differenceInHours(new Date(), date) <= hours;
}

export function isWithinLastDays(date: Date, days: number): boolean {
  return differenceInDays(new Date(), date) <= days;
}

export function getMonthRange(year: number, month: number): { start: Date; end: Date } {
  const date = new Date(year, month - 1, 1);
  return {
    start: startOfMonth(date),
    end: endOfMonth(date),
  };
}

export function getDaysInMonth(year: number, month: number): Date[] {
  const { start, end } = getMonthRange(year, month);
  return eachDayOfInterval({ start, end });
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}秒`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}分${seconds % 60}秒`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}时${minutes}分`;
}

export function formatResponseTime(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function getNextCrawlTime(intervalHours: number, fromDate?: Date): Date {
  const from = fromDate || new Date();
  const next = new Date(from.getTime() + intervalHours * 60 * 60 * 1000);
  return next;
}

export function isScheduledTime(schedule: { timeWindow?: { start: string; end: string }; daysOfWeek?: number[] }, date?: Date): boolean {
  const d = date || new Date();
  
  if (schedule.daysOfWeek && schedule.daysOfWeek.length > 0) {
    const dayOfWeek = d.getDay();
    if (!schedule.daysOfWeek.includes(dayOfWeek)) {
      return false;
    }
  }
  
  if (schedule.timeWindow) {
    const [startH, startM] = schedule.timeWindow.start.split(':').map(Number);
    const [endH, endM] = schedule.timeWindow.end.split(':').map(Number);
    const currentMinutes = d.getHours() * 60 + d.getMinutes();
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    
    if (currentMinutes < startMinutes || currentMinutes > endMinutes) {
      return false;
    }
  }
  
  return true;
}

export function formatCronExpression(frequency: string, intervalHours: number): string {
  switch (frequency) {
    case 'hourly':
      return '0 * * * *';
    case 'daily':
      return '0 0 * * *';
    case 'weekly':
      return '0 0 * * 0';
    default:
      const hours = Math.floor(intervalHours);
      const minutes = Math.round((intervalHours - hours) * 60);
      if (hours >= 24) {
        return `${minutes} 0 */${Math.floor(hours / 24)} * *`;
      }
      return `${minutes} */${hours} * * *`;
  }
}
