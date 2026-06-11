export type SiteStatus = 'active' | 'paused' | 'error';
export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed' | 'paused';
export type TaskType = 'scheduled' | 'manual';
export type DiffType = 'title' | 'content' | 'status' | 'structure';
export type AlertType = 'change_detected' | 'important_change' | 'crawl_error' | 'task_paused';
export type AlertLevel = 'info' | 'warning' | 'critical';
export type LogLevel = 'debug' | 'info' | 'warn' | 'warning' | 'error' | 'success';
export type CrawlFrequency = 'hourly' | 'daily' | 'weekly' | 'custom';
export type PageScopeType = 'single' | 'regex' | 'list';

export interface PageScope {
  type: PageScopeType;
  value: string | string[];
}

export interface ScheduleConfig {
  timeWindow?: { start: string; end: string };
  daysOfWeek?: number[];
}

export interface SnapshotMeta {
  viewport: { width: number; height: number };
  userAgent: string;
}

export interface DiffChange {
  field: string;
  oldValue: string;
  newValue: string;
  diffHtml?: string;
}

export interface Site {
  id: string;
  name: string;
  url: string;
  tags: string[];
  description: string;
  status: SiteStatus;
  createdAt: Date;
  updatedAt: Date;
  lastCrawledAt?: Date;
  nextCrawlAt?: Date;
  crawlRuleId: string;
}

export interface CrawlRule {
  id: string;
  siteId: string;
  frequency: CrawlFrequency;
  intervalHours: number;
  pageScope: PageScope;
  contentSelector: string;
  excludeSelectors: string[];
  captureScreenshot: boolean;
  captureHtml: boolean;
  captureText: boolean;
  ignoreScripts: boolean;
  ignoreStyles: boolean;
  schedule: ScheduleConfig;
  createdAt: Date;
  updatedAt: Date;
}

export interface Task {
  id: string;
  siteId: string;
  type: TaskType;
  status: TaskStatus;
  progress: number;
  scheduledAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  errorMessage?: string;
}

export interface Snapshot {
  id: string;
  siteId: string;
  taskId: string;
  url: string;
  title: string;
  html: string;
  text: string;
  screenshot: string;
  statusCode: number;
  responseTime: number;
  capturedAt: Date;
  meta: SnapshotMeta;
}

export interface Diff {
  id: string;
  siteId: string;
  oldSnapshotId: string;
  newSnapshotId: string;
  diffType: DiffType;
  changes: DiffChange[];
  similarity: number;
  isImportant: boolean;
  note?: string;
  createdAt: Date;
}

export interface Alert {
  id: string;
  siteId: string;
  diffId?: string;
  type: AlertType;
  level: AlertLevel;
  message: string;
  isRead: boolean;
  createdAt: Date;
}

export interface LogEntry {
  id: string;
  taskId?: string;
  siteId?: string;
  level: LogLevel;
  type: string;
  message: string;
  details?: Record<string, unknown>;
  timestamp: Date;
}

export interface MonthlySummary {
  month: string;
  siteId: string;
  siteName: string;
  totalCrawls: number;
  changesDetected: number;
  importantChanges: number;
  errors: number;
  avgResponseTime: number;
  changes: {
    date: Date;
    type: DiffType;
    isImportant: boolean;
    description: string;
  }[];
}

export interface ExportOptions {
  format: 'csv' | 'json';
  dateRange?: { start: Date; end: Date };
  siteIds?: string[];
  includeSnapshots?: boolean;
  includeDiffs?: boolean;
  includeLogs?: boolean;
}

export interface UserPreferences {
  theme: 'dark' | 'light';
  defaultView: 'grid' | 'list';
  autoRefresh: boolean;
  refreshInterval: number;
  notifications: {
    enabled: boolean;
    sound: boolean;
    browser: boolean;
  };
}
