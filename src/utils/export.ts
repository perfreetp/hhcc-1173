import type { Site, Snapshot, Diff, LogEntry, ExportOptions, MonthlySummary } from '@/types';
import { getDiffsByDateRange, getSnapshotsByDateRange } from '@/db';
import { formatDate } from './date';

export function exportToCSV(data: Record<string, unknown>[], filename: string): void {
  if (data.length === 0) return;
  
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row =>
      headers.map(header => {
        const value = row[header];
        if (value === null || value === undefined) return '';
        if (typeof value === 'string' && (value.includes(',') || value.includes('\n') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return String(value);
      }).join(',')
    )
  ].join('\n');

  downloadFile(csvContent, `${filename}.csv`, 'text/csv;charset=utf-8;');
}

export function exportToJSON(data: unknown, filename: string): void {
  const jsonContent = JSON.stringify(data, null, 2);
  downloadFile(jsonContent, `${filename}.json`, 'application/json');
}

function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob(['\ufeff' + content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportInspectionResults(options: ExportOptions): Promise<void> {
  const { format, dateRange, siteIds, includeSnapshots, includeDiffs, includeLogs } = options;
  
  const exportData: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    options,
  };

  if (dateRange) {
    for (const siteId of siteIds || []) {
      if (includeSnapshots) {
        const snapshots = await getSnapshotsByDateRange(siteId, dateRange.start, dateRange.end);
        exportData[`snapshots_${siteId}`] = snapshots.map(s => ({
          ...s,
          capturedAt: formatDate(s.capturedAt),
        }));
      }
      
      if (includeDiffs) {
        const diffs = await getDiffsByDateRange(siteId, dateRange.start, dateRange.end);
        exportData[`diffs_${siteId}`] = diffs.map(d => ({
          ...d,
          createdAt: formatDate(d.createdAt),
        }));
      }
    }
  }

  const filename = `inspection_results_${formatDate(new Date(), 'yyyyMMdd_HHmmss')}`;
  
  if (format === 'json') {
    exportToJSON(exportData, filename);
  } else {
    const flatData: Record<string, unknown>[] = [];
    
    Object.entries(exportData).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((item, index) => {
          flatData.push({
            type: key,
            index,
            ...item,
          });
        });
      }
    });
    
    exportToCSV(flatData, filename);
  }
}

export function exportSites(sites: Site[]): void {
  const data = sites.map(site => ({
    id: site.id,
    name: site.name,
    url: site.url,
    tags: site.tags.join(';'),
    description: site.description,
    status: site.status,
    createdAt: formatDate(site.createdAt),
    lastCrawledAt: site.lastCrawledAt ? formatDate(site.lastCrawledAt) : '',
  }));
  
  exportToCSV(data, `sites_${formatDate(new Date(), 'yyyyMMdd')}`);
}

export function generateSiteExportTemplate(): string {
  const headers = ['name', 'url', 'tags', 'description'];
  const exampleRow = ['示例网站', 'https://example.com', '标签1;标签2', '网站描述'];
  
  return [
    headers.join(','),
    exampleRow.join(','),
  ].join('\n');
}

export function downloadTemplate(): void {
  const content = generateSiteExportTemplate();
  downloadFile(content, 'sites_import_template.csv', 'text/csv;charset=utf-8;');
}

export function parseCSV(csvContent: string): Record<string, string>[] {
  const lines = csvContent.split('\n').filter(line => line.trim());
  if (lines.length < 2) return [];
  
  const headers = parseCSVLine(lines[0]);
  const data: Record<string, string>[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header.trim()] = values[index]?.trim() || '';
    });
    data.push(row);
  }
  
  return data;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current);
  return result;
}

export function validateSiteImport(data: Record<string, string>[]): { valid: Site[]; invalid: { row: number; errors: string[] }[] } {
  const valid: Site[] = [];
  const invalid: { row: number; errors: string[] }[] = [];
  
  data.forEach((row, index) => {
    const errors: string[] = [];
    
    if (!row.name || row.name.trim() === '') {
      errors.push('站点名称不能为空');
    }
    if (!row.url || !isValidUrl(row.url)) {
      errors.push('URL格式不正确');
    }
    
    if (errors.length > 0) {
      invalid.push({ row: index + 1, errors });
    } else {
      valid.push({
        id: generateId(),
        name: row.name.trim(),
        url: row.url.trim(),
        tags: row.tags ? row.tags.split(';').map(t => t.trim()).filter(Boolean) : [],
        description: row.description || '',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
        crawlRuleId: '',
      });
    }
  });
  
  return { valid, invalid };
}

function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

export function exportSnapshot(snapshot: Snapshot, siteName: string): void {
  const data = {
    id: snapshot.id,
    siteName,
    url: snapshot.url,
    title: snapshot.title,
    capturedAt: formatDate(snapshot.capturedAt),
    statusCode: snapshot.statusCode,
    responseTime: snapshot.responseTime,
    text: snapshot.text,
  };
  exportToJSON(data, `snapshot_${siteName}_${formatDate(snapshot.capturedAt, 'yyyyMMdd_HHmmss')}`);
}

export function exportLogs(logs: LogEntry[]): Blob {
  const data = logs.map(log => ({
    ...log,
    timestamp: formatDate(log.timestamp),
  }));
  return new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
}

export function generateMonthSummary(
  snapshots: Snapshot[],
  sites: Site[],
  year: number,
  month: number
): {
  year: number;
  month: number;
  totalSnapshots: number;
  totalDiffs: number;
  importantDiffs: number;
  activeSites: number;
  siteBreakdown: Array<{
    siteId: string;
    siteName: string;
    snapshots: number;
    diffs: number;
    importantDiffs: number;
    avgSimilarity: number;
  }>;
  mostChangedSites: string[];
  keyHighlights: string[];
} {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);

  const monthSnapshots = snapshots.filter((s) => {
    const date = new Date(s.capturedAt);
    return date >= startDate && date < endDate;
  });

  const activeSiteIds = new Set(monthSnapshots.map((s) => s.siteId));

  const siteBreakdown = Array.from(activeSiteIds).map((siteId) => {
    const siteSnapshots = monthSnapshots.filter((s) => s.siteId === siteId);
    return {
      siteId,
      siteName: sites.find((s) => s.id === siteId)?.name || '未知站点',
      snapshots: siteSnapshots.length,
      diffs: 0,
      importantDiffs: 0,
      avgSimilarity: 100,
    };
  });

  siteBreakdown.sort((a, b) => b.diffs - a.diffs);

  const mostChangedSites = siteBreakdown
    .filter((s) => s.diffs > 0)
    .slice(0, 3)
    .map((s) => s.siteName);

  const keyHighlights: string[] = [];
  if (monthSnapshots.length === 0) {
    keyHighlights.push('本月暂无采集数据，建议检查任务配置');
  } else {
    keyHighlights.push(`本月共采集 ${monthSnapshots.length} 份快照`);
    keyHighlights.push(`活跃站点 ${activeSiteIds.size} 个`);
    if (mostChangedSites.length > 0) {
      keyHighlights.push(`最活跃站点: ${mostChangedSites.join(', ')}`);
    }
  }

  return {
    year,
    month,
    totalSnapshots: monthSnapshots.length,
    totalDiffs: 0,
    importantDiffs: 0,
    activeSites: activeSiteIds.size,
    siteBreakdown,
    mostChangedSites,
    keyHighlights,
  };
}

export function exportMonthlySummary(summary: unknown): Blob {
  const s = summary as {
    year: number;
    month: number;
    totalSnapshots: number;
    totalDiffs: number;
    importantDiffs: number;
    activeSites: number;
    keyHighlights: string[];
    siteBreakdown: Array<{ siteName: string; snapshots: number; diffs: number; importantDiffs: number; avgSimilarity: number }>;
  };

  const markdown = `# ${s.year}年${s.month}月 网站档案馆巡检报告

## 概览

| 指标 | 数值 |
|------|------|
| 采集快照 | ${s.totalSnapshots} |
| 内容变化 | ${s.totalDiffs} |
| 重要变化 | ${s.importantDiffs} |
| 活跃站点 | ${s.activeSites} |

## 本月重点

${s.keyHighlights.map(h => `- ${h}`).join('\n')}

## 站点明细

| 站点 | 快照数 | 变化数 | 重要变化 | 平均相似度 |
|------|--------|--------|----------|------------|
${s.siteBreakdown.map(b => `| ${b.siteName} | ${b.snapshots} | ${b.diffs} | ${b.importantDiffs} | ${b.avgSimilarity}% |`).join('\n')}

---

*报告生成时间: ${new Date().toLocaleString('zh-CN')}*
`;

  return new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
}
