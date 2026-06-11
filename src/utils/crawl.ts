import type { Snapshot, Site, CrawlRule, Task, LogEntry, Alert, Diff } from '@/types';
import { generateId } from './export';

export interface CrawlResult {
  success: boolean;
  snapshot?: Snapshot;
  error?: string;
}

export interface MockPageData {
  title: string;
  html: string;
  text: string;
  statusCode: number;
  responseTime: number;
  screenshot: string;
}

const mockSitesData: Record<string, MockPageData[]> = {
  'https://example.com': [
    {
      title: 'Example Domain - 官方网站',
      html: '<!DOCTYPE html><html><head><title>Example Domain</title></head><body><div><h1>Example Domain</h1><p>This domain is for use in illustrative examples in documents.</p></div></body></html>',
      text: 'Example Domain This domain is for use in illustrative examples in documents.',
      statusCode: 200,
      responseTime: 150,
      screenshot: '',
    },
    {
      title: 'Example Domain - 更新版本2',
      html: '<!DOCTYPE html><html><head><title>Example Domain - 更新版本2</title></head><body><div><h1>Example Domain</h1><p>This domain is for use in illustrative examples in documents. You may use this domain in literature without prior coordination or asking for permission.</p></div></body></html>',
      text: 'Example Domain This domain is for use in illustrative examples in documents. You may use this domain in literature without prior coordination or asking for permission.',
      statusCode: 200,
      responseTime: 180,
      screenshot: '',
    },
    {
      title: 'Example Domain - 重大更新',
      html: '<!DOCTYPE html><html><head><title>Example Domain - 重大更新</title></head><body><div><h1>Example Domain - 全新改版</h1><p>欢迎访问 Example Domain，我们刚刚完成了全面改版升级，提供更多功能和更好的用户体验。新增了文档库、示例代码和最佳实践指南。</p></div></body></html>',
      text: 'Example Domain - 全新改版 欢迎访问 Example Domain，我们刚刚完成了全面改版升级，提供更多功能和更好的用户体验。新增了文档库、示例代码和最佳实践指南。',
      statusCode: 200,
      responseTime: 200,
      screenshot: '',
    },
  ],
  'https://news.ycombinator.com': [
    {
      title: 'Hacker News - 技术新闻',
      html: '<html><head><title>Hacker News</title></head><body><h1>Hacker News</h1><ul><li>Breaking: AI breakthrough announced</li><li>New programming language released</li></ul></body></html>',
      text: 'Hacker News Breaking: AI breakthrough announced New programming language released',
      statusCode: 200,
      responseTime: 250,
      screenshot: '',
    },
    {
      title: 'Hacker News - 技术新闻',
      html: '<html><head><title>Hacker News</title></head><body><h1>Hacker News</h1><ul><li>Breaking: AI breakthrough announced</li><li>New programming language released</li><li>Startup raises $50M Series A</li></ul></body></html>',
      text: 'Hacker News Breaking: AI breakthrough announced New programming language released Startup raises $50M Series A',
      statusCode: 200,
      responseTime: 220,
      screenshot: '',
    },
  ],
  'https://github.com': [
    {
      title: 'GitHub - 代码托管',
      html: '<html><head><title>GitHub</title></head><body><h1>GitHub</h1><p>Where the world builds software</p></body></html>',
      text: 'GitHub Where the world builds software',
      statusCode: 200,
      responseTime: 300,
      screenshot: '',
    },
  ],
  'https://developer.mozilla.org': [
    {
      title: 'MDN Web Docs',
      html: '<html><head><title>MDN Web Docs</title></head><body><h1>MDN Web Docs</h1><p>Resources for developers, by developers.</p></body></html>',
      text: 'MDN Web Docs Resources for developers, by developers.',
      statusCode: 200,
      responseTime: 180,
      screenshot: '',
    },
  ],
  'https://stackoverflow.com': [
    {
      title: 'Stack Overflow',
      html: '<html><head><title>Stack Overflow</title></head><body><h1>Stack Overflow</h1><p>Where developers learn, share, and build careers.</p></body></html>',
      text: 'Stack Overflow Where developers learn, share, and build careers.',
      statusCode: 200,
      responseTime: 200,
      screenshot: '',
    },
  ],
};

function generateMockScreenshot(title: string, url: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, 1280, 720);
  gradient.addColorStop(0, '#0F172A');
  gradient.addColorStop(0.5, '#1E293B');
  gradient.addColorStop(1, '#334155');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 720);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(0, 0, 1280, 60);
  
  ctx.fillStyle = '#06B6D4';
  ctx.fillRect(20, 15, 100, 30);
  
  ctx.fillStyle = '#334155';
  ctx.fillRect(140, 20, 400, 20);
  
  ctx.fillStyle = '#475569';
  for (let i = 0; i < 10; i++) {
    ctx.fillRect(40, 100 + i * 50, 1000, 30);
  }
  
  ctx.fillStyle = '#06B6D4';
  ctx.font = 'bold 48px Inter, sans-serif';
  ctx.fillText(title, 50, 200);
  
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '24px Inter, sans-serif';
  ctx.fillText(url, 50, 260);
  
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(50, 300, 600, 200);
  
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(50, 300, 600, 200);
  
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#10B981' : '#06B6D4';
    ctx.fillRect(680, 100 + i * 100, 560, 80);
  }

  return canvas.toDataURL('image/png');
}

export async function crawlSite(site: Site, rule: CrawlRule, task: Task): Promise<CrawlResult> {
  return new Promise((resolve) => {
    const delay = 1000 + Math.random() * 2000;
    
    setTimeout(() => {
      const siteData = mockSitesData[site.url];
      
      if (!siteData) {
        resolve({
          success: false,
          error: `无法访问 ${site.url}，站点不在模拟数据中`,
        });
        return;
      }

      const randomIndex = Math.floor(Math.random() * siteData.length);
      const pageData = siteData[randomIndex];

      const snapshot: Snapshot = {
        id: generateId(),
        siteId: site.id,
        taskId: task.id,
        url: site.url,
        title: pageData.title,
        html: applyContentSelector(pageData.html, rule.contentSelector),
        text: pageData.text,
        screenshot: generateMockScreenshot(pageData.title, site.url),
        statusCode: pageData.statusCode,
        responseTime: pageData.responseTime + Math.floor(Math.random() * 100),
        capturedAt: new Date(),
        meta: {
          viewport: { width: 1280, height: 720 },
          userAgent: 'WebArchiveBot/1.0',
        },
      };

      resolve({
        success: true,
        snapshot,
      });
    }, delay);
  });
}

function applyContentSelector(html: string, selector: string): string {
  if (!selector || selector === 'body') return html;
  return html;
}

export function simulateCrawlProgress(taskId: string, onProgress: (progress: number) => void): Promise<void> {
  return new Promise((resolve) => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 15;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        onProgress(progress);
        resolve();
      } else {
        onProgress(Math.floor(progress));
      }
    }, 300);
  });
}

export function createCrawlTask(siteId: string, type: 'scheduled' | 'manual' = 'manual'): Task {
  return {
    id: generateId(),
    siteId,
    type,
    status: 'pending',
    progress: 0,
    scheduledAt: new Date(),
  };
}

export function createLogEntry(taskId: string, siteId: string, level: 'info' | 'warn' | 'error', message: string, type: string = 'general'): LogEntry {
  return {
    id: generateId(),
    taskId,
    siteId,
    type,
    level,
    message,
    timestamp: new Date(),
  };
}

export function createAlert(siteId: string, diffId: string | undefined, type: Alert['type'], level: Alert['level'], message: string): Alert {
  return {
    id: generateId(),
    siteId,
    diffId,
    type,
    level,
    message,
    isRead: false,
    createdAt: new Date(),
  };
}

export function createDiff(siteId: string, oldSnapshotId: string, newSnapshotId: string, diffType: Diff['diffType'], changes: Diff['changes'], similarity: number): Diff {
  return {
    id: generateId(),
    siteId,
    oldSnapshotId,
    newSnapshotId,
    diffType,
    changes,
    similarity,
    isImportant: similarity < 90,
    createdAt: new Date(),
  };
}

export function createDefaultCrawlRule(siteId: string): CrawlRule {
  return {
    id: generateId(),
    siteId,
    frequency: 'daily',
    intervalHours: 24,
    pageScope: { type: 'single', value: '' },
    contentSelector: 'body',
    excludeSelectors: ['script', 'style', 'nav', 'footer'],
    captureScreenshot: true,
    captureHtml: true,
    captureText: true,
    ignoreScripts: true,
    ignoreStyles: true,
    schedule: {},
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}
