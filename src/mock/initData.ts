import type { Site, CrawlRule, Task, Snapshot, Diff, Alert, LogEntry } from '@/types';
import { generateId, createDefaultCrawlRule } from '@/utils';
import { computeTextDiff } from '@/utils';
import {
  addSite,
  addCrawlRule,
  addTask,
  addSnapshot,
  addDiff,
  addAlert,
  addLog,
  getDB,
} from '@/db';

const MOCK_SITES = [
  {
    name: 'Example Domain',
    url: 'https://example.com',
    tags: ['示例', '测试'],
    description: '用于示例和文档的域名',
    status: 'active' as const,
  },
  {
    name: 'Hacker News',
    url: 'https://news.ycombinator.com',
    tags: ['技术', '新闻'],
    description: '技术新闻聚合平台',
    status: 'active' as const,
  },
  {
    name: 'GitHub',
    url: 'https://github.com',
    tags: ['开发', '代码'],
    description: '全球最大的代码托管平台',
    status: 'active' as const,
  },
  {
    name: 'MDN Web Docs',
    url: 'https://developer.mozilla.org',
    tags: ['文档', 'Web开发'],
    description: 'Web开发文档权威资源',
    status: 'active' as const,
  },
  {
    name: 'Stack Overflow',
    url: 'https://stackoverflow.com',
    tags: ['问答', '开发'],
    description: '程序员问答社区',
    status: 'paused' as const,
  },
];

const SITE_VERSIONS: Record<string, { title: string; text: string }[]> = {
  'https://example.com': [
    {
      title: 'Example Domain - 初始版本',
      text: 'Example Domain This domain is for use in illustrative examples in documents.',
    },
    {
      title: 'Example Domain - 更新版本',
      text: 'Example Domain This domain is for use in illustrative examples in documents. You may use this domain in literature without prior coordination.',
    },
    {
      title: 'Example Domain - 重大更新',
      text: 'Example Domain - 全新改版 欢迎访问 Example Domain，我们刚刚完成了全面改版升级，提供更多功能和更好的用户体验。新增了文档库、示例代码和最佳实践指南。',
    },
  ],
  'https://news.ycombinator.com': [
    {
      title: 'Hacker News - 技术新闻',
      text: 'Hacker News Breaking: AI breakthrough announced New programming language released',
    },
    {
      title: 'Hacker News - 技术新闻',
      text: 'Hacker News Breaking: AI breakthrough announced New programming language released Startup raises $50M Series A',
    },
  ],
  'https://github.com': [
    {
      title: 'GitHub - 代码托管',
      text: 'GitHub Where the world builds software Millions of developers use GitHub to build amazing projects.',
    },
  ],
  'https://developer.mozilla.org': [
    {
      title: 'MDN Web Docs',
      text: 'MDN Web Docs Resources for developers, by developers. Complete documentation for Web APIs and technologies.',
    },
  ],
  'https://stackoverflow.com': [
    {
      title: 'Stack Overflow',
      text: 'Stack Overflow Where developers learn, share, and build careers. The largest online community for programmers.',
    },
  ],
};

function generateMockScreenshot(title: string, subtitle: string, timestamp: Date): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d')!;

  const hue = (timestamp.getDate() * 10) % 360;
  const gradient = ctx.createLinearGradient(0, 0, 1280, 720);
  gradient.addColorStop(0, `hsl(${hue}, 60%, 10%)`);
  gradient.addColorStop(0.5, `hsl(${hue}, 50%, 18%)`);
  gradient.addColorStop(1, `hsl(${hue}, 40%, 25%)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 720);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(0, 0, 1280, 70);
  
  ctx.fillStyle = `hsl(${hue + 180}, 70%, 55%)`;
  ctx.fillRect(25, 20, 120, 35);
  
  ctx.fillStyle = '#334155';
  ctx.fillRect(165, 25, 500, 25);

  ctx.fillStyle = `hsl(${hue + 180}, 80%, 60%)`;
  ctx.font = 'bold 52px Inter, sans-serif';
  ctx.fillText(title, 50, 180);
  
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '22px Inter, sans-serif';
  ctx.fillText(subtitle, 50, 230);

  ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
  ctx.fillRect(50, 270, 800, 250);
  ctx.strokeStyle = `hsla(${hue + 180}, 70%, 55%, 0.3)`;
  ctx.lineWidth = 2;
  ctx.strokeRect(50, 270, 800, 250);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '16px Inter, sans-serif';
  for (let i = 0; i < 6; i++) {
    const lineX = 80;
    const lineY = 310 + i * 35;
    const lineWidth = 400 + Math.random() * 300;
    ctx.fillRect(lineX, lineY, lineWidth, 4);
  }

  for (let i = 0; i < 4; i++) {
    const cardColor = i % 2 === 0 ? '#10B981' : '#06B6D4';
    ctx.fillStyle = cardColor + '40';
    ctx.fillRect(900, 100 + i * 130, 330, 100);
    ctx.strokeStyle = cardColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(900, 100 + i * 130, 330, 100);
    
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.fillText(`更新内容 ${i + 1}`, 920, 135 + i * 130);
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(0, 680, 1280, 40);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '14px JetBrains Mono, monospace';
  ctx.fillText(timestamp.toLocaleString('zh-CN'), 20, 705);
  ctx.fillText(`v${Math.floor(Math.random() * 100)}.${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 10)}`, 1150, 705);

  return canvas.toDataURL('image/png');
}

function generateHistoricalDate(daysAgo: number, hoursOffset: number = 0): Date {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(date.getHours() + hoursOffset);
  date.setMinutes(Math.floor(Math.random() * 60));
  date.setSeconds(Math.floor(Math.random() * 60));
  return date;
}

export async function initMockData(): Promise<void> {
  const db = await getDB();
  
  const sitesCount = await db.count('sites');
  if (sitesCount > 0) {
    console.log('Mock data already exists, skipping initialization');
    return;
  }

  console.log('Initializing mock data...');

  for (let i = 0; i < MOCK_SITES.length; i++) {
    const siteData = MOCK_SITES[i];
    const siteId = generateId();
    const ruleId = generateId();
    const versions = SITE_VERSIONS[siteData.url] || SITE_VERSIONS['https://example.com'];

    const now = new Date();
    const site: Site = {
      id: siteId,
      name: siteData.name,
      url: siteData.url,
      tags: siteData.tags,
      description: siteData.description,
      status: siteData.status,
      createdAt: generateHistoricalDate(30 + i),
      updatedAt: generateHistoricalDate(i),
      lastCrawledAt: generateHistoricalDate(0, -2 - i),
      nextCrawlAt: new Date(now.getTime() + (12 + i) * 60 * 60 * 1000),
      crawlRuleId: ruleId,
    };

    const rule: CrawlRule = {
      ...createDefaultCrawlRule(siteId),
      id: ruleId,
      frequency: i % 3 === 0 ? 'daily' : i % 3 === 1 ? 'hourly' : 'weekly',
      intervalHours: i % 3 === 0 ? 24 : i % 3 === 1 ? 6 : 168,
      createdAt: site.createdAt,
      updatedAt: site.updatedAt,
    };

    await addSite(site);
    await addCrawlRule(rule);

    for (let v = 0; v < versions.length; v++) {
      const version = versions[v];
      const capturedAt = generateHistoricalDate(versions.length - v - 1, v * 4);
      const taskId = generateId();

      const task: Task = {
        id: taskId,
        siteId,
        type: v === versions.length - 1 ? 'manual' : 'scheduled',
        status: 'completed',
        progress: 100,
        scheduledAt: capturedAt,
        startedAt: capturedAt,
        completedAt: new Date(capturedAt.getTime() + 1500 + Math.random() * 2000),
      };
      await addTask(task);

      const snapshot: Snapshot = {
        id: generateId(),
        siteId,
        taskId,
        url: siteData.url,
        title: version.title,
        html: `<html><head><title>${version.title}</title></head><body>${version.text}</body></html>`,
        text: version.text,
        screenshot: generateMockScreenshot(version.title, siteData.url, capturedAt),
        statusCode: 200,
        responseTime: 100 + Math.floor(Math.random() * 300),
        capturedAt,
        meta: {
          viewport: { width: 1280, height: 720 },
          userAgent: 'WebArchiveBot/1.0',
        },
      };
      await addSnapshot(snapshot);

      const logEntry: LogEntry = {
        id: generateId(),
        taskId,
        siteId,
        type: 'crawl_complete',
        level: 'info',
        message: `成功采集 ${siteData.name}，响应时间 ${snapshot.responseTime}ms`,
        timestamp: capturedAt,
      };
      await addLog(logEntry);

      if (v > 0) {
        const prevVersion = versions[v - 1];
        const titleDiff = computeTextDiff(prevVersion.title, version.title);
        const contentDiff = computeTextDiff(prevVersion.text, version.text);

        if (titleDiff.similarity < 100 || contentDiff.similarity < 100) {
          const changes = [];
          if (titleDiff.similarity < 100) {
            changes.push({
              field: 'title',
              oldValue: prevVersion.title,
              newValue: version.title,
              diffHtml: titleDiff.html,
            });
          }
          if (contentDiff.similarity < 100) {
            changes.push({
              field: 'content',
              oldValue: prevVersion.text.substring(0, 300),
              newValue: version.text.substring(0, 300),
              diffHtml: contentDiff.html,
            });
          }

          const isImportant = contentDiff.similarity < 90;
          const diffId = generateId();

          const diff: Diff = {
            id: diffId,
            siteId,
            oldSnapshotId: snapshot.id,
            newSnapshotId: snapshot.id,
            diffType: contentDiff.similarity < 100 ? 'content' : 'title',
            changes,
            similarity: Math.min(titleDiff.similarity, contentDiff.similarity),
            isImportant,
            createdAt: capturedAt,
          };
          await addDiff(diff);

          const alert: Alert = {
            id: generateId(),
            siteId,
            diffId,
            type: isImportant ? 'important_change' : 'change_detected',
            level: isImportant ? 'warning' : 'info',
            message: isImportant
              ? `${siteData.name} 检测到重要变化，相似度 ${diff.similarity}%`
              : `${siteData.name} 有内容更新`,
            isRead: Math.random() > 0.5,
            createdAt: capturedAt,
          };
          await addAlert(alert);
        }
      }
    }

    if (Math.random() > 0.7) {
      const errorDate = generateHistoricalDate(2, -3);
      const errorTask: Task = {
        id: generateId(),
        siteId,
        type: 'scheduled',
        status: 'failed',
        progress: 50,
        scheduledAt: errorDate,
        startedAt: errorDate,
        completedAt: new Date(errorDate.getTime() + 5000),
        errorMessage: '连接超时，无法访问目标网站',
      };
      await addTask(errorTask);

      const errorLog: LogEntry = {
        id: generateId(),
        taskId: errorTask.id,
        siteId,
        type: 'crawl_error',
        level: 'error',
        message: `采集失败: ${errorTask.errorMessage}`,
        timestamp: errorDate,
      };
      await addLog(errorLog);

      const errorAlert: Alert = {
        id: generateId(),
        siteId,
        type: 'crawl_error',
        level: 'critical',
        message: `${siteData.name} 采集任务失败: ${errorTask.errorMessage}`,
        isRead: false,
        createdAt: errorDate,
      };
      await addAlert(errorAlert);
    }
  }

  console.log('Mock data initialization complete');
}

export async function clearAllData(): Promise<void> {
  const db = await getDB();
  const stores = ['sites', 'crawlRules', 'tasks', 'snapshots', 'diffs', 'alerts', 'logs'] as const;
  for (const store of stores) {
    await db.clear(store);
  }
  console.log('All data cleared');
}
