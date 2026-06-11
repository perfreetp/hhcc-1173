import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Play,
  Pause,
  Square,
  RefreshCw,
  Clock,
  Globe,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
  MoreHorizontal,
  Download,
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
  DataTable,
  type Column,
  Pagination,
  Modal,
  ModalFooter,
} from '@/components';
import { useTasksStore, useSitesStore, useAppStore } from '@/stores';
import type { Task } from '@/types';
import { formatDateLabel, formatTimeAgo, formatDuration } from '@/utils';

export default function Tasks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { tasks, stats, loadTasks, createTask, executeTask, pauseTask, resumeTask, cancelTask, runAllPending } =
    useTasksStore();
  const { sites, loadSites } = useSitesStore();
  const { showToast } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [executingTask, setExecutingTask] = useState<string | null>(null);
  const [executingProgress, setExecutingProgress] = useState(0);

  const pageSize = 15;

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([loadTasks(), loadSites()]);
      setIsLoading(false);
    };
    loadData();
  }, [loadTasks, loadSites]);

  useEffect(() => {
    if (searchParams.get('action') === 'run') {
      handleRunAll();
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const filteredTasks = statusFilter
    ? tasks.filter((t) => t.status === statusFilter)
    : tasks;

  const paginatedTasks = filteredTasks.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredTasks.length / pageSize);

  const handleRunNow = async (task: Task) => {
    setExecutingTask(task.id);
    setExecutingProgress(0);
    const success = await executeTask(task, (progress) => setExecutingProgress(progress));
    if (success) {
      showToast('采集完成', 'success');
    } else {
      showToast('采集失败', 'error');
    }
    setExecutingTask(null);
    setExecutingProgress(0);
  };

  const handleCreateTask = async (siteId: string) => {
    const task = await createTask(siteId, 'manual');
    if (task) {
      showToast('任务已创建', 'success');
      handleRunNow(task);
    }
  };

  const handleRunAll = async () => {
    showToast('开始执行所有待执行任务', 'info');
    await runAllPending();
    showToast('所有任务执行完成', 'success');
  };

  const handlePause = async (task: Task) => {
    const success = await pauseTask(task.id);
    if (success) {
      showToast('任务已暂停', 'success');
    }
  };

  const handleResume = async (task: Task) => {
    const success = await resumeTask(task.id);
    if (success) {
      showToast('任务已恢复', 'success');
    }
  };

  const handleCancel = async (task: Task) => {
    const success = await cancelTask(task.id);
    if (success) {
      showToast('任务已取消', 'success');
      setSelectedTask(null);
    }
  };

  if (isLoading) {
    return <Loading text="加载任务列表..." />;
  }

  const getSiteName = (siteId: string) => {
    return sites.find((s) => s.id === siteId)?.name || '未知站点';
  };

  const getDuration = (task: Task) => {
    if (task.startedAt && task.completedAt) {
      const ms = task.completedAt.getTime() - task.startedAt.getTime();
      return formatDuration(Math.floor(ms / 1000));
    }
    return '-';
  };

  const StatusIcon = ({ status }: { status: Task['status'] }) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-success" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-danger" />;
      case 'running':
        return <Loader2 className="w-4 h-4 text-primary animate-spin" />;
      case 'paused':
        return <Pause className="w-4 h-4 text-warning" />;
      default:
        return <Clock className="w-4 h-4 text-text-muted" />;
    }
  };

  const columns: Column<Task>[] = [
    {
      key: 'site',
      title: '站点',
      sortable: true,
      render: (_, row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-surface-hover flex items-center justify-center flex-shrink-0">
            <Globe className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-text-primary">{getSiteName(row.siteId)}</p>
            <p className="text-xs text-text-muted">
              {row.type === 'manual' ? '手动任务' : '定时任务'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      title: '状态',
      sortable: true,
      render: (value, row) => (
        <div className="flex items-center gap-2">
          <StatusIcon status={row.status} />
          <Badge status={value as string} dot />
        </div>
      ),
    },
    {
      key: 'progress',
      title: '进度',
      render: (value, row) => {
        const isCurrentExecuting = executingTask === row.id;
        const currentProgress = isCurrentExecuting ? executingProgress : value;
        return (
          <div className="flex items-center gap-2">
            <div className="w-32 h-1.5 bg-surface-hover rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  row.status === 'failed'
                    ? 'bg-danger'
                    : row.status === 'completed'
                    ? 'bg-success'
                    : 'bg-primary'
                }`}
                style={{ width: `${currentProgress}%` }}
              />
            </div>
            <span className="text-xs text-text-muted font-mono w-10">
              {String(currentProgress)}%
            </span>
            {isCurrentExecuting && <Loader2 className="w-3 h-3 text-primary animate-spin" />}
          </div>
        );
      },
    },
    {
      key: 'scheduledAt',
      title: '计划时间',
      sortable: true,
      render: (value) => formatDateLabel(value as Date),
    },
    {
      key: 'duration',
      title: '耗时',
      render: (_, row) => <span className="font-mono text-text-secondary">{getDuration(row)}</span>,
    },
    {
      key: 'actions',
      title: '操作',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          {row.status === 'pending' && (
            <Button
              variant="ghost"
              size="sm"
              icon={<Play className="w-4 h-4 text-success" />}
              onClick={() => handleRunNow(row)}
              disabled={!!executingTask}
              title="立即执行"
            />
          )}
          {row.status === 'running' && (
            <Button
              variant="ghost"
              size="sm"
              icon={<Pause className="w-4 h-4 text-warning" />}
              onClick={() => handlePause(row)}
              title="暂停"
            />
          )}
          {row.status === 'paused' && (
            <Button
              variant="ghost"
              size="sm"
              icon={<Play className="w-4 h-4 text-success" />}
              onClick={() => handleResume(row)}
              title="恢复"
            />
          )}
          {(row.status === 'pending' || row.status === 'paused') && (
            <Button
              variant="ghost"
              size="sm"
              icon={<Square className="w-4 h-4 text-danger" />}
              onClick={() => handleCancel(row)}
              title="取消"
            />
          )}
          <Button
            variant="ghost"
            size="sm"
            icon={<MoreHorizontal className="w-4 h-4" />}
            onClick={() => setSelectedTask(row)}
            title="详情"
          />
        </div>
      ),
    },
  ];

  const statusFilters = [
    { label: '全部', value: null, count: tasks.length },
    { label: '等待中', value: 'pending', count: stats.pending },
    { label: '执行中', value: 'running', count: stats.running },
    { label: '已完成', value: 'completed', count: stats.completed },
    { label: '已失败', value: 'failed', count: stats.failed },
    { label: '已暂停', value: 'paused', count: stats.paused },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">截图任务</h1>
          <p className="text-sm text-text-muted mt-1">
            共 {tasks.length} 个任务，{stats.pending} 个等待执行
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={() => loadTasks()}
          >
            刷新
          </Button>
          {stats.pending > 0 && (
            <Button
              variant="success"
              icon={<Play className="w-4 h-4" />}
              onClick={handleRunAll}
              disabled={!!executingTask}
            >
              执行全部 ({stats.pending})
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {statusFilters.map((filter) => (
          <button
            key={filter.label}
            onClick={() => {
              setStatusFilter(filter.value);
              setCurrentPage(1);
            }}
            className={`p-3 rounded border transition-all text-left ${
              statusFilter === filter.value
                ? 'bg-primary/10 border-primary/30'
                : 'bg-surface border-surface-border hover:border-primary/30'
            }`}
          >
            <p className="text-2xl font-bold text-text-primary font-mono">{filter.count}</p>
            <p className="text-xs text-text-muted mt-1">{filter.label}</p>
          </button>
        ))}
      </div>

      <Card>
        {filteredTasks.length === 0 ? (
          <EmptyState
            title="暂无任务"
            description={statusFilter ? '没有符合筛选条件的任务' : '创建采集任务后将显示在这里'}
            action={
              <Button
                variant="primary"
                icon={<Play className="w-4 h-4" />}
                onClick={() => navigate('/sites')}
              >
                选择站点采集
              </Button>
            }
          />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={paginatedTasks}
              rowKey={(row) => row.id}
              onRowClick={(row) => setSelectedTask(row)}
            />
            {totalPages > 1 && (
              <div className="px-4">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredTasks.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </>
        )}
      </Card>

      <Modal
        isOpen={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        title="任务详情"
        size="md"
      >
        {selectedTask && (
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-3 p-4 bg-background-secondary rounded">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Globe className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-text-primary">{getSiteName(selectedTask.siteId)}</h3>
                <p className="text-sm text-text-muted">
                  {selectedTask.type === 'manual' ? '手动采集任务' : '定时采集任务'}
                </p>
              </div>
              <Badge status={selectedTask.status} dot />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-text-muted mb-1">状态</p>
                <div className="flex items-center gap-2">
                  <StatusIcon status={selectedTask.status} />
                  <span className="text-text-primary font-medium">
                    {selectedTask.status === 'pending'
                      ? '等待执行'
                      : selectedTask.status === 'running'
                      ? '执行中'
                      : selectedTask.status === 'completed'
                      ? '已完成'
                      : selectedTask.status === 'failed'
                      ? '执行失败'
                      : '已暂停'}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1">进度</p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-surface-hover rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        selectedTask.status === 'failed'
                          ? 'bg-danger'
                          : selectedTask.status === 'completed'
                          ? 'bg-success'
                          : 'bg-primary'
                      }`}
                      style={{ width: `${selectedTask.progress}%` }}
                    />
                  </div>
                  <span className="text-sm font-mono text-text-primary">{selectedTask.progress}%</span>
                </div>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1">计划时间</p>
                <p className="text-text-primary">{formatDateLabel(selectedTask.scheduledAt)}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1">耗时</p>
                <p className="text-text-primary font-mono">{getDuration(selectedTask)}</p>
              </div>
              {selectedTask.startedAt && (
                <div>
                  <p className="text-xs text-text-muted mb-1">开始时间</p>
                  <p className="text-text-primary">{formatDateLabel(selectedTask.startedAt)}</p>
                </div>
              )}
              {selectedTask.completedAt && (
                <div>
                  <p className="text-xs text-text-muted mb-1">完成时间</p>
                  <p className="text-text-primary">{formatDateLabel(selectedTask.completedAt)}</p>
                </div>
              )}
            </div>

            {selectedTask.errorMessage && (
              <div className="p-3 bg-danger/10 border border-danger/30 rounded">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-danger flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-danger">错误信息</p>
                    <p className="text-sm text-danger/80 mt-1">{selectedTask.errorMessage}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-surface-border">
              <p className="text-xs text-text-muted mb-2">任务ID</p>
              <code className="text-xs text-text-secondary bg-background-secondary px-2 py-1 rounded font-mono break-all">
                {selectedTask.id}
              </code>
            </div>
          </div>
        )}
        <ModalFooter>
          <Button variant="ghost" onClick={() => setSelectedTask(null)}>
            关闭
          </Button>
          {selectedTask?.status === 'pending' && (
            <Button variant="primary" onClick={() => selectedTask && handleRunNow(selectedTask)}>
              立即执行
            </Button>
          )}
        </ModalFooter>
      </Modal>
    </div>
  );
}
