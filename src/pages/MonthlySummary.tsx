import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  ArrowLeft,
  Download,
  BarChart3,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Globe,
  FileText,
  AlertCircle,
} from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Badge,
  EmptyState,
} from '@/components';
import { useSnapshotsStore, useDiffsStore, useSitesStore, useAppStore } from '@/stores';
import type { Snapshot, Diff } from '@/types';
import { exportMonthlySummary, formatDateLabel } from '@/utils';

interface MonthlySummaryData {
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
}

export default function MonthlySummary() {
  const location = useLocation();
  const navigate = useNavigate();
  const { snapshots } = useSnapshotsStore();
  const { diffs } = useDiffsStore();
  const { sites } = useSitesStore();
  const { showToast } = useAppStore();
  const [summary] = useState<MonthlySummaryData>(() => {
    if (location.state?.summary) {
      return location.state.summary;
    }
    // 如果没有传入，生成当前月份的摘要
    const now = new Date();
    return generateSummary(now.getFullYear(), now.getMonth() + 1);
  });
  const [year, setYear] = useState(location.state?.year || new Date().getFullYear());
  const [month, setMonth] = useState(location.state?.month || new Date().getMonth() + 1);

  function generateSummary(y: number, m: number): MonthlySummaryData {
    const startDate = new Date(y, m - 1, 1);
    const endDate = new Date(y, m, 1);

    const monthSnapshots = snapshots.filter((s) => {
      const date = new Date(s.capturedAt);
      return date >= startDate && date < endDate;
    });

    const monthDiffs = diffs.filter((d) => {
      const date = new Date(d.createdAt);
      return date >= startDate && date < endDate;
    });

    const importantDiffs = monthDiffs.filter((d) => d.isImportant);
    const activeSiteIds = new Set(monthSnapshots.map((s) => s.siteId));

    const siteBreakdown = Array.from(activeSiteIds).map((siteId) => {
      const siteSnapshots = monthSnapshots.filter((s) => s.siteId === siteId);
      const siteDiffs = monthDiffs.filter((d) => d.siteId === siteId);
      const siteImportantDiffs = siteDiffs.filter((d) => d.isImportant);
      const avgSimilarity =
        siteDiffs.length > 0
          ? siteDiffs.reduce((sum, d) => sum + d.similarity, 0) / siteDiffs.length
          : 100;

      return {
        siteId,
        siteName: sites.find((s) => s.id === siteId)?.name || '未知站点',
        snapshots: siteSnapshots.length,
        diffs: siteDiffs.length,
        importantDiffs: siteImportantDiffs.length,
        avgSimilarity: Math.round(avgSimilarity),
      };
    });

    siteBreakdown.sort((a, b) => b.diffs - a.diffs);

    const mostChangedSites = siteBreakdown
      .filter((s) => s.diffs > 0)
      .slice(0, 3)
      .map((s) => s.siteName);

    const keyHighlights: string[] = [];
    if (importantDiffs.length > 0) {
      keyHighlights.push(`本月检测到 ${importantDiffs.length} 条重要变化，需重点关注`);
    }
    if (monthDiffs.length > 0) {
      const avgSim =
        monthDiffs.reduce((sum, d) => sum + d.similarity, 0) / monthDiffs.length;
      keyHighlights.push(`平均页面相似度为 ${Math.round(avgSim)}%`);
    }
    if (mostChangedSites.length > 0) {
      keyHighlights.push(`变化最频繁的站点: ${mostChangedSites.join(', ')}`);
    }
    if (monthSnapshots.length === 0) {
      keyHighlights.push('本月暂无采集数据，建议检查任务配置');
    }

    return {
      year: y,
      month: m,
      totalSnapshots: monthSnapshots.length,
      totalDiffs: monthDiffs.length,
      importantDiffs: importantDiffs.length,
      activeSites: activeSiteIds.size,
      siteBreakdown,
      mostChangedSites,
      keyHighlights,
    };
  }

  const handleMonthChange = (direction: number) => {
    let newYear = year;
    let newMonth = month + direction;
    if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    } else if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    }
    setYear(newYear);
    setMonth(newMonth);
    const newSummary = generateSummary(newYear, newMonth);
    // @ts-ignore - 修改state
    useState._current = newSummary;
    window.location.reload();
  };

  const handleExport = () => {
    const blob = exportMonthlySummary(summary);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `月度摘要_${year}-${String(month).padStart(2, '0')}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('导出成功', 'success');
  };

  const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            icon={<ArrowLeft className="w-4 h-4" />}
            onClick={() => navigate('/archive')}
          >
            返回
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">月度摘要</h1>
            <p className="text-sm text-text-muted mt-1">
              {year}年{monthNames[month - 1]}巡检报告
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-surface border border-surface-border rounded p-1">
            <button
              onClick={() => handleMonthChange(-1)}
              className="p-2 hover:bg-surface-hover rounded transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-text-muted" />
            </button>
            <span className="px-4 text-text-primary font-medium">
              {year}-{String(month).padStart(2, '0')}
            </span>
            <button
              onClick={() => handleMonthChange(1)}
              className="p-2 hover:bg-surface-hover rounded transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-text-muted rotate-180" />
            </button>
          </div>
          <Button variant="primary" icon={<Download className="w-4 h-4" />} onClick={handleExport}>
            导出报告
          </Button>
        </div>
      </div>

      {summary.totalSnapshots === 0 && summary.totalDiffs === 0 ? (
        <EmptyState
          title="本月无数据"
          description="该月份没有采集记录，请选择其他月份或开始采集任务"
          action={
            <Button
              variant="primary"
              onClick={() => navigate('/sites')}
            >
              开始采集
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-surface border border-surface-border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <BarChart3 className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-text-primary font-mono">
                    {summary.totalSnapshots}
                  </p>
                  <p className="text-xs text-text-muted">采集快照</p>
                </div>
              </div>
            </div>
            <div className="p-4 bg-surface border border-surface-border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-warning/10 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-text-primary font-mono">
                    {summary.totalDiffs}
                  </p>
                  <p className="text-xs text-text-muted">内容变化</p>
                </div>
              </div>
            </div>
            <div className="p-4 bg-surface border border-surface-border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-danger/10 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-danger" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-text-primary font-mono">
                    {summary.importantDiffs}
                  </p>
                  <p className="text-xs text-text-muted">重要变化</p>
                </div>
              </div>
            </div>
            <div className="p-4 bg-surface border border-surface-border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-success/10 rounded-lg">
                  <Globe className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-text-primary font-mono">
                    {summary.activeSites}
                  </p>
                  <p className="text-xs text-text-muted">活跃站点</p>
                </div>
              </div>
            </div>
          </div>

          {summary.keyHighlights.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle icon={<AlertCircle className="w-5 h-5 text-primary" />}>
                  本月重点
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {summary.keyHighlights.map((highlight, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-3 bg-background-secondary rounded"
                  >
                    <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                    <p className="text-text-primary">{highlight}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle icon={<FileText className="w-5 h-5 text-primary" />}>
                站点明细
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-surface-border">
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                        站点
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-text-muted uppercase tracking-wider">
                        快照数
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-text-muted uppercase tracking-wider">
                        变化数
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-text-muted uppercase tracking-wider">
                        重要变化
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-text-muted uppercase tracking-wider">
                        平均相似度
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.siteBreakdown.map((item) => (
                      <tr
                        key={item.siteId}
                        className="border-b border-surface-border/50 hover:bg-surface-hover/50 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Globe className="w-4 h-4 text-primary" />
                            <span className="text-text-primary font-medium">
                              {item.siteName}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="text-text-primary font-mono">{item.snapshots}</span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`font-mono ${
                              item.diffs > 5 ? 'text-warning' : 'text-text-primary'
                            }`}
                          >
                            {item.diffs}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {item.importantDiffs > 0 ? (
                            <Badge variant="danger">{item.importantDiffs}</Badge>
                          ) : (
                            <span className="text-text-muted">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-20 h-1.5 bg-surface-hover rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  item.avgSimilarity < 80
                                    ? 'bg-danger'
                                    : item.avgSimilarity < 95
                                    ? 'bg-warning'
                                    : 'bg-success'
                                }`}
                                style={{ width: `${item.avgSimilarity}%` }}
                              />
                            </div>
                            <span
                              className={`text-sm font-mono ${
                                item.avgSimilarity < 80
                                  ? 'text-danger'
                                  : item.avgSimilarity < 95
                                  ? 'text-warning'
                                  : 'text-success'
                              }`}
                            >
                              {item.avgSimilarity}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {summary.mostChangedSites.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle icon={<TrendingUp className="w-5 h-5 text-warning" />}>
                  最活跃站点
                </CardTitle>
              </CardHeader>
              <CardContent className="flex gap-3">
                {summary.mostChangedSites.map((siteName, idx) => (
                  <div
                    key={siteName}
                    className="flex-1 p-4 bg-background-secondary rounded text-center"
                  >
                    <p className="text-2xl font-bold text-text-primary font-mono">
                      {idx + 1}
                    </p>
                    <p className="text-sm text-text-secondary mt-1">{siteName}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
