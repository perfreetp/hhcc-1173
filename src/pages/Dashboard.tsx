import { useEffect, useState } from 'react';
import {
  Globe,
  Camera,
  GitCompare,
  Bell,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Play,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  StatCard,
  Button,
  Badge,
  Loading,
  EmptyState,
} from '@/components';
import { useSitesStore, useTasksStore, useAlertsStore, useDiffsStore } from '@/stores';
import { formatTimeAgo, formatDateLabel, formatResponseTime } from '@/utils';
import { useNavigate } from 'react-router-dom';

interface ActivityItem {
  id: string;
  type: 'crawl' | 'diff' | 'alert' | 'task';
  title: string;
  description: string;
  timestamp: Date;
  status: 'success' | 'warning' | 'error' | 'info';
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { sites, loadSites } = useSitesStore();
  const { tasks, stats: taskStats, loadTasks, createTask, executeTask } = useTasksStore();
  const { alerts, unreadCount, loadAlerts } = useAlertsStore();
  const { diffs, importantCount, loadDiffs } = useDiffsStore();
  const [isLoading, setIsLoading] = useState(true);
  const [activities, setActivities] = useState<ActivityItem[]>([]);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([
        loadSites(),
        loadTasks(),
        loadAlerts(),
        loadDiffs(),
      ]);
      setIsLoading(false);
    };
    loadData();
  }, [loadSites, loadTasks, loadAlerts, loadDiffs]);

  useEffect(() => {
    const allActivities: ActivityItem[] = [];

    tasks.slice(0, 5).forEach((task) => {
      const site = sites.find((s) => s.id === task.siteId);
      allActivities.push({
        id: `task-${task.id}`,
        type: 'task',
        title: `${task.type === 'manual' ? '手动' : '定时'}采集任务`,
        description: `${site?.name || '未知站点'} - ${
          task.status === 'completed' ? '采集成功' : task.status === 'failed' ? '采集失败' : '执行中'
        }`,
        timestamp: task.scheduledAt,
        status: task.status === 'completed' ? 'success' : task.status === 'failed' ? 'error' : 'info',
      });
    });

    diffs.slice(0, 5).forEach((diff) => {
      const site = sites.find((s) => s.id === diff.siteId);
      allActivities.push({
        id: `diff-${diff.id}`,
        type: 'diff',
        title: '内容变化检测',
        description: `${site?.name || '未知站点'} - 相似度 ${diff.similarity}%`,
        timestamp: diff.createdAt,
        status: diff.isImportant ? 'warning' : 'info',
      });
    });

    alerts.slice(0, 5).forEach((alert) => {
      const site = sites.find((s) => s.id === alert.siteId);
      allActivities.push({
        id: `alert-${alert.id}`,
        type: 'alert',
        title: '告警通知',
        description: `${site?.name || '未知站点'} - ${alert.message}`,
        timestamp: alert.createdAt,
        status: alert.level === 'critical' ? 'error' : alert.level === 'warning' ? 'warning' : 'info',
      });
    });

    allActivities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    setActivities(allActivities.slice(0, 10));
  }, [tasks, diffs, alerts, sites]);

  const handleQuickCrawl = async (siteId: string) => {
    const task = await createTask(siteId, 'manual');
    if (task) {
      await executeTask(task);
    }
  };

  const chartData = [
    { name: '周一', 采集: 12, 变化: 3 },
    { name: '周二', 采集: 15, 变化: 5 },
    { name: '周三', 采集: 10, 变化: 2 },
    { name: '周四', 采集: 18, 变化: 4 },
    { name: '周五', 采集: 14, 变化: 6 },
    { name: '周六', 采集: 8, 变化: 1 },
    { name: '周日', 采集: 11, 变化: 2 },
  ];

  const statusChartData = [
    { name: '成功', value: taskStats.completed, color: '#10B981' },
    { name: '运行中', value: taskStats.running, color: '#06B6D4' },
    { name: '等待中', value: taskStats.pending, color: '#94A3B8' },
    { name: '失败', value: taskStats.failed, color: '#EF4444' },
  ];

  if (isLoading) {
    return <Loading text="加载仪表盘..." />;
  }

  const StatusIcon = ({ status }: { status: ActivityItem['status'] }) => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-success" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-warning" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-danger" />;
      default:
        return <Clock className="w-4 h-4 text-primary" />;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">仪表盘</h1>
          <p className="text-sm text-text-muted mt-1">网站档案馆监控概览</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => navigate('/sites?action=add')}
          >
            添加站点
          </Button>
          <Button
            variant="primary"
            icon={<Play className="w-4 h-4" />}
            onClick={() => navigate('/tasks?action=run')}
          >
            立即采集
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="监控站点"
          value={sites.length}
          icon={Globe}
          change={12}
          trend="up"
          color="primary"
        />
        <StatCard
          title="采集任务"
          value={taskStats.completed + taskStats.running}
          icon={Camera}
          change={8}
          trend="up"
          color="success"
        />
        <StatCard
          title="差异检测"
          value={importantCount}
          icon={GitCompare}
          change={5}
          trend="up"
          color="warning"
        />
        <StatCard
          title="未读告警"
          value={unreadCount}
          icon={Bell}
          change={unreadCount > 0 ? 0 : -100}
          trend={unreadCount > 0 ? 'up' : 'down'}
          color={unreadCount > 0 ? 'danger' : 'success'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>本周采集趋势</CardTitle>
            <div className="flex items-center gap-4 text-xs text-text-muted">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-primary" />
                采集次数
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-warning" />
                差异次数
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                  <YAxis stroke="#94A3B8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1E293B',
                      border: '1px solid #334155',
                      borderRadius: '4px',
                    }}
                    labelStyle={{ color: '#F8FAFC' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="采集"
                    stroke="#06B6D4"
                    strokeWidth={2}
                    dot={{ fill: '#06B6D4', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="变化"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    dot={{ fill: '#F59E0B', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>任务状态分布</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                  <XAxis type="number" stroke="#94A3B8" fontSize={12} />
                  <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={12} width={60} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1E293B',
                      border: '1px solid #334155',
                      borderRadius: '4px',
                    }}
                    labelStyle={{ color: '#F8FAFC' }}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {statusChartData.map((entry, index) => (
                      <rect key={index} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>最近活动</CardTitle>
            <button
              onClick={() => navigate('/logs')}
              className="text-sm text-primary hover:text-primary-light flex items-center gap-1"
            >
              查看全部 <ArrowRight className="w-4 h-4" />
            </button>
          </CardHeader>
          <CardContent className="p-0">
            {activities.length === 0 ? (
              <EmptyState
                title="暂无活动记录"
                description="开始采集任务后，活动记录将显示在这里"
              />
            ) : (
              <div className="divide-y divide-surface-border">
                {activities.slice(0, 6).map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-start gap-4 p-4 hover:bg-surface-hover/50 transition-colors cursor-pointer"
                    onClick={() => {
                      if (activity.type === 'alert') navigate('/alerts');
                      else if (activity.type === 'diff') navigate('/diff');
                      else if (activity.type === 'task') navigate('/tasks');
                    }}
                  >
                    <div
                      className={`p-2 rounded-lg ${
                        activity.status === 'success'
                          ? 'bg-success/10'
                          : activity.status === 'warning'
                          ? 'bg-warning/10'
                          : activity.status === 'error'
                          ? 'bg-danger/10'
                          : 'bg-primary/10'
                      }`}
                    >
                      <StatusIcon status={activity.status} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-text-primary">{activity.title}</p>
                        <span className="text-xs text-text-muted flex-shrink-0">
                          {formatTimeAgo(activity.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-text-muted mt-0.5 truncate">
                        {activity.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>活跃站点</CardTitle>
            <button
              onClick={() => navigate('/sites')}
              className="text-sm text-primary hover:text-primary-light flex items-center gap-1"
            >
              全部站点 <ArrowRight className="w-4 h-4" />
            </button>
          </CardHeader>
          <CardContent className="p-0">
            {sites.length === 0 ? (
              <EmptyState
                title="暂无站点"
                description="添加要监控的网站开始使用"
                action={
                  <Button variant="primary" onClick={() => navigate('/sites?action=add')}>
                    添加站点
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-surface-border">
                {sites.slice(0, 5).map((site) => (
                  <div
                    key={site.id}
                    className="flex items-center gap-3 p-4 hover:bg-surface-hover/50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/sites/${site.id}`)}
                  >
                    <div className="w-10 h-10 rounded bg-surface-hover flex items-center justify-center flex-shrink-0">
                      <Globe className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-text-primary truncate">{site.name}</p>
                        <Badge status={site.status} dot />
                      </div>
                      <p className="text-xs text-text-muted mt-0.5 truncate">{site.url}</p>
                      {site.lastCrawledAt && (
                        <p className="text-xs text-text-disabled mt-1">
                          上次采集: {formatDateLabel(site.lastCrawledAt)}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Play className="w-4 h-4" />}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickCrawl(site.id);
                      }}
                      title="立即采集"
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>最近告警</CardTitle>
            <button
              onClick={() => navigate('/alerts')}
              className="text-sm text-primary hover:text-primary-light flex items-center gap-1"
            >
              全部告警 <ArrowRight className="w-4 h-4" />
            </button>
          </CardHeader>
          <CardContent className="p-0">
            {alerts.length === 0 ? (
              <EmptyState title="暂无告警" description="系统运行正常" />
            ) : (
              <div className="divide-y divide-surface-border max-h-80 overflow-y-auto">
                {alerts.slice(0, 5).map((alert) => {
                  const site = sites.find((s) => s.id === alert.siteId);
                  return (
                    <div
                      key={alert.id}
                      className={`flex items-start gap-3 p-4 hover:bg-surface-hover/50 transition-colors cursor-pointer ${
                        !alert.isRead ? 'bg-primary/5' : ''
                      }`}
                      onClick={() => navigate('/alerts')}
                    >
                      <span
                        className={`w-2 h-2 mt-2 rounded-full flex-shrink-0 ${
                          alert.level === 'critical'
                            ? 'bg-danger animate-pulse'
                            : alert.level === 'warning'
                            ? 'bg-warning'
                            : 'bg-primary'
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-text-primary truncate">
                            {site?.name || '未知站点'}
                          </p>
                          <span className="text-xs text-text-muted flex-shrink-0 ml-2">
                            {formatTimeAgo(alert.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-text-secondary mt-1 truncate">{alert.message}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>待执行任务</CardTitle>
            <button
              onClick={() => navigate('/tasks')}
              className="text-sm text-primary hover:text-primary-light flex items-center gap-1"
            >
              全部任务 <ArrowRight className="w-4 h-4" />
            </button>
          </CardHeader>
          <CardContent className="p-0">
            {tasks.filter((t) => t.status === 'pending' || t.status === 'running').length === 0 ? (
              <EmptyState
                title="暂无待执行任务"
                description="创建新的采集任务后将显示在这里"
                action={
                  <Button variant="primary" onClick={() => navigate('/tasks?action=run')}>
                    创建任务
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-surface-border max-h-80 overflow-y-auto">
                {tasks
                  .filter((t) => t.status === 'pending' || t.status === 'running')
                  .slice(0, 5)
                  .map((task) => {
                    const site = sites.find((s) => s.id === task.siteId);
                    return (
                      <div
                        key={task.id}
                        className="flex items-center gap-3 p-4 hover:bg-surface-hover/50 transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-text-primary truncate">
                              {site?.name || '未知站点'}
                            </p>
                            <Badge status={task.status} dot />
                          </div>
                          <div className="flex items-center gap-4 mt-1">
                            <span className="text-xs text-text-muted">
                              计划: {formatDateLabel(task.scheduledAt)}
                            </span>
                            {task.status === 'running' && (
                              <div className="flex items-center gap-2">
                                <div className="w-24 h-1.5 bg-surface-hover rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-primary rounded-full transition-all"
                                    style={{ width: `${task.progress}%` }}
                                  />
                                </div>
                                <span className="text-xs text-primary">{task.progress}%</span>
                              </div>
                            )}
                          </div>
                        </div>
                        {task.status === 'pending' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<Play className="w-4 h-4" />}
                            onClick={() => handleQuickCrawl(task.siteId)}
                            title="立即执行"
                          />
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
