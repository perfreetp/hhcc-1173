import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  Trash2,
  CheckCheck,
  AlertTriangle,
  AlertCircle,
  Info,
  XCircle,
  Settings,
  Filter,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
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
  Modal,
  ModalFooter,
} from '@/components';
import { useAlertsStore, useSitesStore, useAppStore } from '@/stores';
import type { Alert } from '@/types';
import { formatTimeAgo, formatDateLabel } from '@/utils';

export default function Alerts() {
  const navigate = useNavigate();
  const { alerts, unreadCount, totalCount, loadAlerts, markRead, markAllRead, remove } =
    useAlertsStore();
  const { sites, loadSites } = useSitesStore();
  const { showToast } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);
  const [levelFilter, setLevelFilter] = useState<string | null>(null);
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([loadAlerts(), loadSites()]);
      setIsLoading(false);
    };
    loadData();
  }, [loadAlerts, loadSites]);

  const filteredAlerts = alerts.filter((alert) => {
    if (levelFilter && alert.level !== levelFilter) return false;
    if (readFilter === 'unread' && alert.isRead) return false;
    if (readFilter === 'read' && !alert.isRead) return false;
    return true;
  });

  const handleMarkRead = async (alert: Alert) => {
    const success = await markRead(alert.id);
    if (success) {
      showToast('已标记为已读', 'success');
    }
  };

  const handleMarkAllRead = async () => {
    const success = await markAllRead();
    if (success) {
      showToast('全部标记为已读', 'success');
    }
  };

  const handleDelete = async (id: string) => {
    const success = await remove(id);
    if (success) {
      showToast('告警已删除', 'success');
    }
    setDeleteConfirm(null);
    setSelectedAlert(null);
  };

  if (isLoading) {
    return <Loading text="加载告警列表..." />;
  }

  const getSiteName = (siteId: string) => {
    return sites.find((s) => s.id === siteId)?.name || '未知站点';
  };

  const LevelIcon = ({ level }: { level: Alert['level'] }) => {
    switch (level) {
      case 'critical':
        return <XCircle className="w-5 h-5 text-danger" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-warning" />;
      default:
        return <Info className="w-5 h-5 text-primary" />;
    }
  };

  const columns: Column<Alert>[] = [
    {
      key: 'level',
      title: '级别',
      sortable: true,
      render: (value, row) => (
        <div className="flex items-center gap-2">
          <LevelIcon level={row.level} />
          <Badge
            variant={
              value === 'critical'
                ? 'danger'
                : value === 'warning'
                ? 'warning'
                : 'primary'
            }
          >
            {value === 'critical' ? '严重' : value === 'warning' ? '警告' : '信息'}
          </Badge>
        </div>
      ),
    },
    {
      key: 'site',
      title: '站点',
      sortable: true,
      render: (_, row) => (
        <span className="text-text-primary font-medium">
          {getSiteName(row.siteId)}
        </span>
      ),
    },
    {
      key: 'type',
      title: '类型',
      render: (value) => (
        <span className="text-text-secondary">
          {value === 'important_change'
            ? '重要变化'
            : value === 'change_detected'
            ? '内容变化'
            : value === 'crawl_error'
            ? '采集错误'
            : '任务暂停'}
        </span>
      ),
    },
    {
      key: 'message',
      title: '消息',
      render: (value) => (
        <span className="text-text-secondary truncate max-w-md block">{value as string}</span>
      ),
    },
    {
      key: 'isRead',
      title: '状态',
      render: (value) => (
        <Badge variant={value ? 'muted' : 'primary'}>
          {value ? '已读' : '未读'}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      title: '时间',
      sortable: true,
      render: (value) => (
        <span className="text-text-secondary text-sm">
          {formatTimeAgo(value as Date)}
        </span>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          {!row.isRead && (
            <Button
              variant="ghost"
              size="sm"
              icon={<Check className="w-4 h-4" />}
              onClick={(e) => {
                e.stopPropagation();
                handleMarkRead(row);
              }}
              title="标记已读"
            />
          )}
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 className="w-4 h-4 text-danger" />}
            onClick={(e) => {
              e.stopPropagation();
              setDeleteConfirm(row.id);
            }}
            className="hover:text-danger"
            title="删除"
          />
        </div>
      ),
    },
  ];

  const levelStats = {
    critical: alerts.filter((a) => a.level === 'critical').length,
    warning: alerts.filter((a) => a.level === 'warning').length,
    info: alerts.filter((a) => a.level === 'info').length,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">告警中心</h1>
          <p className="text-sm text-text-muted mt-1">
            共 {totalCount} 条告警，{unreadCount} 条未读
          </p>
        </div>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <Button
              variant="secondary"
              icon={<CheckCheck className="w-4 h-4" />}
              onClick={handleMarkAllRead}
            >
              全部已读
            </Button>
          )}
          <Button
            variant="secondary"
            icon={<Settings className="w-4 h-4" />}
            onClick={() => navigate('/sites')}
          >
            告警设置
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div
          onClick={() => {
            setReadFilter('all');
            setLevelFilter(null);
          }}
          className={`p-4 rounded border cursor-pointer transition-all ${
            readFilter === 'all' && !levelFilter
              ? 'bg-primary/10 border-primary/30'
              : 'bg-surface border-surface-border hover:border-primary/30'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Bell className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary font-mono">{totalCount}</p>
              <p className="text-xs text-text-muted">全部告警</p>
            </div>
          </div>
        </div>
        <div
          onClick={() => {
            setReadFilter('unread');
            setLevelFilter(null);
          }}
          className={`p-4 rounded border cursor-pointer transition-all ${
            readFilter === 'unread'
              ? 'bg-primary/10 border-primary/30'
              : 'bg-surface border-surface-border hover:border-primary/30'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-warning/10 rounded-lg">
              <AlertCircle className="w-5 h-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary font-mono">{unreadCount}</p>
              <p className="text-xs text-text-muted">未读告警</p>
            </div>
          </div>
        </div>
        <div
          onClick={() => setLevelFilter('critical')}
          className={`p-4 rounded border cursor-pointer transition-all ${
            levelFilter === 'critical'
              ? 'bg-danger/10 border-danger/30'
              : 'bg-surface border-surface-border hover:border-danger/30'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-danger/10 rounded-lg">
              <XCircle className="w-5 h-5 text-danger" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary font-mono">
                {levelStats.critical}
              </p>
              <p className="text-xs text-text-muted">严重告警</p>
            </div>
          </div>
        </div>
        <div
          onClick={() => setLevelFilter('warning')}
          className={`p-4 rounded border cursor-pointer transition-all ${
            levelFilter === 'warning'
              ? 'bg-warning/10 border-warning/30'
              : 'bg-surface border-surface-border hover:border-warning/30'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-warning/10 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary font-mono">
                {levelStats.warning}
              </p>
              <p className="text-xs text-text-muted">警告</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 bg-surface border border-surface-border rounded overflow-hidden">
          <button
            onClick={() => setReadFilter('all')}
            className={`px-4 py-2 text-sm transition-colors ${
              readFilter === 'all'
                ? 'bg-primary text-white'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            全部
          </button>
          <button
            onClick={() => setReadFilter('unread')}
            className={`px-4 py-2 text-sm transition-colors ${
              readFilter === 'unread'
                ? 'bg-primary text-white'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            未读
          </button>
          <button
            onClick={() => setReadFilter('read')}
            className={`px-4 py-2 text-sm transition-colors ${
              readFilter === 'read'
                ? 'bg-primary text-white'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            已读
          </button>
        </div>
        <div className="flex-1" />
        <select
          value={levelFilter || ''}
          onChange={(e) => setLevelFilter(e.target.value || null)}
          className="px-3 py-2 bg-surface border border-surface-border rounded text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
        >
          <option value="">全部级别</option>
          <option value="critical">严重</option>
          <option value="warning">警告</option>
          <option value="info">信息</option>
        </select>
      </div>

      <Card>
        {filteredAlerts.length === 0 ? (
          <EmptyState
          title="暂无告警"
          description="系统运行正常，没有新的告警将显示在这里"
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredAlerts}
          rowKey={(row) => row.id}
          onRowClick={(row) => {
            setSelectedAlert(row);
            if (!row.isRead) {
              handleMarkRead(row);
            }
          }}
          rowClassName={(row) => (row.isRead ? 'opacity-70' : '')}
        />
      )}
      </Card>

      <Modal
        isOpen={!!selectedAlert}
        onClose={() => setSelectedAlert(null)}
        title="告警详情"
        size="md"
      >
        {selectedAlert && (
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-3 p-4 bg-background-secondary rounded">
              <div className={`p-2 rounded-lg flex-shrink-0 ${
                selectedAlert.level === 'critical'
                  ? 'bg-danger/10'
                  : selectedAlert.level === 'warning'
                  ? 'bg-warning/10'
                  : 'bg-primary/10'
              }`}>
                <LevelIcon level={selectedAlert.level} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-text-primary">
                    {getSiteName(selectedAlert.siteId)}
                  </span>
                  <Badge
                    variant={
                      selectedAlert.level === 'critical'
                        ? 'danger'
                        : selectedAlert.level === 'warning'
                        ? 'warning'
                        : 'primary'
                    }
                  >
                    {selectedAlert.level === 'critical'
                      ? '严重'
                      : selectedAlert.level === 'warning'
                      ? '警告'
                      : '信息'}
                  </Badge>
                </div>
                <p className="text-text-secondary">{selectedAlert.message}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-text-muted mb-1">告警类型</p>
                <p className="text-text-primary">
                  {selectedAlert.type === 'important_change'
                    ? '重要变化检测'
                    : selectedAlert.type === 'change_detected'
                    ? '内容变化'
                    : selectedAlert.type === 'crawl_error'
                    ? '采集错误'
                    : '任务暂停'}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1">创建时间</p>
                <p className="text-text-primary">
                  {formatDateLabel(selectedAlert.createdAt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1">状态</p>
                <p className="text-text-primary">
                  {selectedAlert.isRead ? '已读' : '未读'}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1">告警ID</p>
                <code className="text-xs text-text-secondary bg-background-secondary px-2 py-1 rounded">
                  {selectedAlert.id}
                </code>
              </div>
            </div>

            {selectedAlert.diffId && (
              <Button
                variant="primary"
                className="w-full"
                onClick={() => {
                  navigate(`/diff?diffId=${selectedAlert.diffId}`);
                  setSelectedAlert(null);
                }}
              >
                查看关联差异详情
              </Button>
            )}
          </div>
        )}
        <ModalFooter>
          <Button variant="ghost" onClick={() => setSelectedAlert(null)}>
            关闭
          </Button>
          {!selectedAlert?.isRead && (
            <Button
              variant="secondary"
              onClick={() => selectedAlert && handleMarkRead(selectedAlert)}
            >
              标记已读
            </Button>
          )}
        </ModalFooter>
      </Modal>

      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="删除告警"
        size="sm"
      >
        <div className="p-6">
          <p className="text-text-secondary">
            确定要删除这条告警吗？删除后不可恢复。
          </p>
        </div>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setDeleteConfirm(null)}>
            取消
          </Button>
          <Button
            variant="danger"
            onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
          >
            删除
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
