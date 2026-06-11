import { useEffect, useState } from 'react';
import {
  FileText,
  Search,
  Filter,
  Download,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Info,
  AlertTriangle,
  Clock,
  Play,
  Settings,
} from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Badge,
  Loading,
  EmptyState,
  Pagination,
} from '@/components';
import { useLogsStore, useSitesStore, useAppStore } from '@/stores';
import type { LogEntry } from '@/types';
import { formatDateLabel, formatTimeAgo, exportLogs } from '@/utils';

export default function Logs() {
  const { logs, loadLogs, clearLogs, stats } = useLogsStore();
  const { sites, loadSites } = useSitesStore();
  const { showToast } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  const pageSize = 50;

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([loadLogs(), loadSites()]);
      setIsLoading(false);
    };
    loadData();
  }, [loadLogs, loadSites]);

  const getSiteName = (siteId?: string) => {
    if (!siteId) return '-';
    return sites.find((s) => s.id === siteId)?.name || '未知站点';
  };

  const filteredLogs = logs.filter((log) => {
    if (levelFilter && log.level !== levelFilter) return false;
    if (typeFilter && log.type !== typeFilter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        log.message.toLowerCase().includes(query) ||
        log.type.toLowerCase().includes(query) ||
        getSiteName(log.siteId).toLowerCase().includes(query)
      );
    }
    return true;
  });

  const paginatedLogs = filteredLogs.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredLogs.length / pageSize);

  const handleExport = () => {
    const blob = exportLogs(filteredLogs);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `运行日志_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('导出成功', 'success');
  };

  const handleClear = async () => {
    const success = await clearLogs();
    if (success) {
      showToast('日志已清空', 'success');
    }
    setShowClearConfirm(false);
  };

  if (isLoading) {
    return <Loading text="加载运行日志..." />;
  }

  const LevelIcon = ({ level }: { level: LogEntry['level'] }) => {
    switch (level) {
      case 'error':
        return <XCircle className="w-4 h-4 text-danger" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-warning" />;
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-success" />;
      default:
        return <Info className="w-4 h-4 text-primary" />;
    }
  };

  const typeLabels: Record<string, string> = {
    crawl_start: '任务开始',
    crawl_complete: '任务完成',
    crawl_error: '采集错误',
    diff_found: '差异发现',
    alert_sent: '告警发送',
    snapshot_saved: '快照保存',
    task_created: '任务创建',
    task_paused: '任务暂停',
    task_cancelled: '任务取消',
    site_created: '站点创建',
    site_updated: '站点更新',
    site_deleted: '站点删除',
    config_changed: '配置变更',
  };

  const TypeIcon = ({ type }: { type: string }) => {
    switch (type) {
      case 'crawl_start':
      case 'crawl_complete':
        return <Play className="w-4 h-4" />;
      case 'crawl_error':
        return <AlertCircle className="w-4 h-4" />;
      case 'diff_found':
        return <FileText className="w-4 h-4" />;
      case 'snapshot_saved':
        return <FileText className="w-4 h-4" />;
      case 'task_created':
      case 'task_paused':
      case 'task_cancelled':
        return <Settings className="w-4 h-4" />;
      default:
        return <Info className="w-4 h-4" />;
    }
  };

  const levelFilters = [
    { label: '全部', value: null, count: logs.length },
    { label: '错误', value: 'error', count: stats.errors, color: 'danger' },
    { label: '警告', value: 'warning', count: stats.warnings, color: 'warning' },
    { label: '成功', value: 'success', count: stats.success, color: 'success' },
    { label: '信息', value: 'info', count: stats.info, color: 'primary' },
  ];

  const typeOptions = [
    { value: null, label: '全部类型' },
    { value: 'crawl_start', label: '任务开始' },
    { value: 'crawl_complete', label: '任务完成' },
    { value: 'crawl_error', label: '采集错误' },
    { value: 'diff_found', label: '差异发现' },
    { value: 'snapshot_saved', label: '快照保存' },
    { value: 'task_created', label: '任务创建' },
    { value: 'site_created', label: '站点创建' },
    { value: 'config_changed', label: '配置变更' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">运行日志</h1>
          <p className="text-sm text-text-muted mt-1">
            共 {logs.length} 条日志记录
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="搜索日志..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-9 pr-4 py-2 bg-surface border border-surface-border rounded text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/50 w-64"
            />
          </div>
          <Button variant="secondary" icon={<Download className="w-4 h-4" />} onClick={handleExport}>
            导出
          </Button>
          <Button
            variant="danger"
            onClick={() => setShowClearConfirm(true)}
            disabled={logs.length === 0}
          >
            清空日志
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {levelFilters.map((filter) => (
          <button
            key={filter.label}
            onClick={() => {
              setLevelFilter(filter.value);
              setCurrentPage(1);
            }}
            className={`p-3 rounded border transition-all text-left ${
              levelFilter === filter.value
                ? `bg-${filter.color || 'primary'}/10 border-${filter.color || 'primary'}/30`
                : 'bg-surface border-surface-border hover:border-primary/30'
            }`}
          >
            <p className="text-2xl font-bold text-text-primary font-mono">
              {filter.count}
            </p>
            <p className="text-xs text-text-muted mt-1">{filter.label}</p>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <select
          value={typeFilter || ''}
          onChange={(e) => {
            setTypeFilter(e.target.value || null);
            setCurrentPage(1);
          }}
          className="px-3 py-2 bg-surface border border-surface-border rounded text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
        >
          {typeOptions.map((opt) => (
            <option key={opt.value || 'all'} value={opt.value || ''}>
              {opt.label}
            </option>
          ))}
        </select>
        <div className="flex-1" />
        <span className="text-sm text-text-muted">
          显示 {filteredLogs.length} 条记录
        </span>
      </div>

      <Card>
        {filteredLogs.length === 0 ? (
          <EmptyState
            title="暂无日志"
            description="系统运行日志将显示在这里"
          />
        ) : (
          <>
            <div className="divide-y divide-surface-border">
              {paginatedLogs.map((log) => (
                <div
                  key={log.id}
                  className={`hover:bg-surface-hover/50 transition-colors cursor-pointer ${
                    log.level === 'error' ? 'bg-danger/5' : ''
                  }`}
                  onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                >
                  <div className="px-4 py-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex-shrink-0">
                        <LevelIcon level={log.level} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3">
                          <Badge
                            variant={
                              log.level === 'error'
                                ? 'danger'
                                : log.level === 'warning'
                                ? 'warning'
                                : log.level === 'success'
                                ? 'success'
                                : 'primary'
                            }
                            size="sm"
                          >
                            {log.level === 'error'
                              ? '错误'
                              : log.level === 'warning'
                              ? '警告'
                              : log.level === 'success'
                              ? '成功'
                              : '信息'}
                          </Badge>
                          <span className="text-xs text-text-muted flex items-center gap-1">
                            <TypeIcon type={log.type} />
                            {typeLabels[log.type] || log.type}
                          </span>
                          {log.siteId && (
                            <span className="text-xs text-text-muted">
                              • {getSiteName(log.siteId)}
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-sm mt-1 ${
                            log.level === 'error' ? 'text-danger' : 'text-text-secondary'
                          }`}
                        >
                          {log.message}
                        </p>
                        {expandedLog === log.id && log.details && (
                          <div className="mt-2 p-3 bg-background-secondary rounded">
                            <pre className="text-xs text-text-muted whitespace-pre-wrap font-mono">
                              {JSON.stringify(log.details, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-xs text-text-muted flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTimeAgo(log.timestamp)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-surface-border">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredLogs.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </>
        )}
      </Card>

      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface border border-surface-border rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6 border-b border-surface-border">
              <h2 className="text-lg font-semibold text-text-primary">清空日志</h2>
            </div>
            <div className="p-6">
              <p className="text-text-secondary">
                确定要清空所有日志吗？此操作不可撤销。
              </p>
            </div>
            <div className="p-4 border-t border-surface-border flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setShowClearConfirm(false)}>
                取消
              </Button>
              <Button variant="danger" onClick={handleClear}>
                确认清空
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
