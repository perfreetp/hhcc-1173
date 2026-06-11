import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Edit3,
  Trash2,
  Play,
  Pause,
  Settings2,
  Camera,
  GitCompare,
  Clock,
  Globe,
  AlertCircle,
  Save,
  X,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
  Button,
  Badge,
  Loading,
  EmptyState,
  Modal,
  ModalFooter,
  TagInput,
  DataTable,
  type Column,
} from '@/components';
import { useSitesStore, useTasksStore, useSnapshotsStore, useDiffsStore, useAppStore } from '@/stores';
import {
  formatTimeAgo,
  formatDateLabel,
  formatResponseTime,
  formatCronExpression,
  validateUrl,
} from '@/utils';
import type { CrawlRule, Snapshot, Diff, Task } from '@/types';

type TabType = 'overview' | 'rules' | 'snapshots' | 'diffs' | 'tasks';

export default function SiteDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentSite, currentRule, loadSite, updateExistingSite, removeSite, changeSiteStatus, updateRule, allTags } =
    useSitesStore();
  const { tasks, loadTasks, createTask, executeTask } = useTasksStore();
  const { snapshots, loadSnapshots } = useSnapshotsStore();
  const { diffs, loadDiffs } = useDiffsStore();
  const { showToast } = useAppStore();

  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [isEditingRule, setIsEditingRule] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editData, setEditData] = useState({
    name: '',
    url: '',
    tags: [] as string[],
    description: '',
  });
  const [editRuleData, setEditRuleData] = useState<CrawlRule | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [expandedSnapshot, setExpandedSnapshot] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadData(id);
    }
  }, [id]);

  const loadData = async (siteId: string) => {
    setIsLoading(true);
    await Promise.all([
      loadSite(siteId),
      loadTasks(),
      loadSnapshots(siteId),
      loadDiffs(siteId),
    ]);
    setIsLoading(false);
  };

  useEffect(() => {
    if (currentSite) {
      setEditData({
        name: currentSite.name,
        url: currentSite.url,
        tags: currentSite.tags,
        description: currentSite.description,
      });
    }
  }, [currentSite]);

  useEffect(() => {
    if (currentRule) {
      setEditRuleData(currentRule);
    }
  }, [currentRule]);

  const handleStartEdit = () => {
    setIsEditing(true);
    setFormErrors({});
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    if (currentSite) {
      setEditData({
        name: currentSite.name,
        url: currentSite.url,
        tags: currentSite.tags,
        description: currentSite.description,
      });
    }
    setFormErrors({});
  };

  const handleSave = async () => {
    const errors: Record<string, string> = {};
    if (!editData.name.trim()) errors.name = '站点名称不能为空';
    if (!editData.url.trim()) errors.url = 'URL不能为空';
    else if (!validateUrl(editData.url)) errors.url = 'URL格式不正确';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (id) {
      const result = await updateExistingSite(id, editData);
      if (result) {
        showToast('站点信息已更新', 'success');
        setIsEditing(false);
      } else {
        showToast('更新失败', 'error');
      }
    }
  };

  const handleToggleStatus = async () => {
    if (currentSite && id) {
      const newStatus = currentSite.status === 'active' ? 'paused' : 'active';
      const success = await changeSiteStatus(id, newStatus);
      if (success) {
        showToast(`站点已${newStatus === 'active' ? '启用' : '暂停'}`, 'success');
      }
    }
  };

  const handleDelete = async () => {
    if (id) {
      const success = await removeSite(id);
      if (success) {
        showToast('站点已删除', 'success');
        navigate('/sites');
      } else {
        showToast('删除失败', 'error');
      }
      setShowDeleteConfirm(false);
    }
  };

  const handleRunNow = async () => {
    if (id) {
      const task = await createTask(id, 'manual');
      if (task) {
        showToast('采集任务已启动', 'success');
        await executeTask(task);
      }
    }
  };

  const handleSaveRule = async () => {
    if (editRuleData && id) {
      const result = await updateRule(editRuleData.id, editRuleData);
      if (result) {
        showToast('采集规则已更新', 'success');
        setIsEditingRule(false);
      } else {
        showToast('更新失败', 'error');
      }
    }
  };

  const siteTasks = tasks.filter((t) => t.siteId === id).slice(0, 10);
  const siteSnapshots = snapshots.slice(0, 10);
  const siteDiffs = diffs.slice(0, 10);

  if (isLoading) {
    return <Loading text="加载站点详情..." />;
  }

  if (!currentSite) {
    return (
      <EmptyState
        title="站点不存在"
        description="无法找到该站点，可能已被删除"
        action={
          <Button variant="primary" onClick={() => navigate('/sites')}>
            返回站点列表
          </Button>
        }
      />
    );
  }

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: '概览', icon: <Globe className="w-4 h-4" /> },
    { id: 'rules', label: '采集规则', icon: <Settings2 className="w-4 h-4" /> },
    { id: 'snapshots', label: '历史快照', icon: <Camera className="w-4 h-4" /> },
    { id: 'diffs', label: '差异记录', icon: <GitCompare className="w-4 h-4" /> },
    { id: 'tasks', label: '采集任务', icon: <Clock className="w-4 h-4" /> },
  ];

  const taskColumns: Column<Task>[] = [
    {
      key: 'type',
      title: '类型',
      render: (value) => (
        <Badge variant={value === 'manual' ? 'primary' : 'muted'}>
          {value === 'manual' ? '手动' : '定时'}
        </Badge>
      ),
    },
    {
      key: 'status',
      title: '状态',
      render: (value) => <Badge status={value as string} dot />,
    },
    {
      key: 'progress',
      title: '进度',
      render: (value, row) => (
        <div className="flex items-center gap-2">
          <div className="w-24 h-1.5 bg-surface-hover rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                row.status === 'failed' ? 'bg-danger' : row.status === 'completed' ? 'bg-success' : 'bg-primary'
              }`}
              style={{ width: `${value}%` }}
            />
          </div>
          <span className="text-xs text-text-muted">{String(value)}%</span>
        </div>
      ),
    },
    {
      key: 'scheduledAt',
      title: '计划时间',
      render: (value) => formatDateLabel(value as Date),
    },
    {
      key: 'completedAt',
      title: '完成时间',
      render: (value) => (value ? formatDateLabel(value as Date) : '-'),
    },
  ];

  const snapshotColumns: Column<Snapshot>[] = [
    {
      key: 'capturedAt',
      title: '采集时间',
      render: (value) => formatDateLabel(value as Date),
    },
    {
      key: 'title',
      title: '页面标题',
      render: (value) => (
        <span className="text-text-primary truncate max-w-xs block">{value as string}</span>
      ),
    },
    {
      key: 'statusCode',
      title: '状态码',
      render: (value) => (
        <Badge variant={(value as number) === 200 ? 'success' : 'danger'}>
          {value as number}
        </Badge>
      ),
    },
    {
      key: 'responseTime',
      title: '响应时间',
      render: (value) => formatResponseTime(value as number),
    },
    {
      key: 'actions',
      title: '操作',
      render: (_, row) => (
        <Button
          variant="ghost"
          size="sm"
          icon={expandedSnapshot === row.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          onClick={() => setExpandedSnapshot(expandedSnapshot === row.id ? null : row.id)}
        />
      ),
    },
  ];

  const diffColumns: Column<Diff>[] = [
    {
      key: 'createdAt',
      title: '时间',
      render: (value) => formatDateLabel(value as Date),
    },
    {
      key: 'diffType',
      title: '类型',
      render: (value) => (
        <Badge variant={value === 'content' ? 'primary' : value === 'title' ? 'warning' : 'muted'}>
          {value === 'content' ? '内容' : value === 'title' ? '标题' : value === 'status' ? '状态' : '结构'}
        </Badge>
      ),
    },
    {
      key: 'similarity',
      title: '相似度',
      render: (value) => (
        <span className={`font-mono ${(value as number) < 90 ? 'text-warning' : 'text-text-secondary'}`}>
          {value as number}%
        </span>
      ),
    },
    {
      key: 'isImportant',
      title: '重要',
      render: (value) =>
        value ? (
          <CheckCircle2 className="w-5 h-5 text-warning" />
        ) : (
          <XCircle className="w-5 h-5 text-text-muted" />
        ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate('/sites')} icon={<ArrowLeft className="w-4 h-4" />}>
          返回
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            {isEditing ? (
              <input
                type="text"
                value={editData.name}
                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                className="text-2xl font-bold bg-transparent border-b border-primary/50 text-text-primary focus:outline-none focus:border-primary"
              />
            ) : (
              <h1 className="text-2xl font-bold text-text-primary">{currentSite.name}</h1>
            )}
            <Badge status={currentSite.status} dot />
          </div>
          {isEditing ? (
            <input
              type="text"
              value={editData.url}
              onChange={(e) => setEditData({ ...editData, url: e.target.value })}
              className="text-sm text-text-muted mt-1 bg-transparent border-b border-surface-border focus:outline-none focus:border-primary w-full max-w-md"
            />
          ) : (
            <a
              href={currentSite.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-text-muted mt-1 hover:text-primary transition-colors"
            >
              {currentSite.url}
            </a>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <Button variant="ghost" onClick={handleCancelEdit} icon={<X className="w-4 h-4" />}>
                取消
              </Button>
              <Button variant="primary" onClick={handleSave} icon={<Save className="w-4 h-4" />}>
                保存
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={handleRunNow} icon={<Play className="w-4 h-4" />}>
                立即采集
              </Button>
              <Button
                variant={currentSite.status === 'active' ? 'warning' : 'success'}
                icon={currentSite.status === 'active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                onClick={handleToggleStatus}
              >
                {currentSite.status === 'active' ? '暂停' : '启用'}
              </Button>
              <Button variant="ghost" onClick={handleStartEdit} icon={<Edit3 className="w-4 h-4" />} />
              <Button
                variant="ghost"
                onClick={() => setShowDeleteConfirm(true)}
                icon={<Trash2 className="w-4 h-4 text-danger" />}
                className="hover:text-danger"
              />
            </>
          )}
        </div>
      </div>

      {isEditing && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1.5">站点名称</label>
                <input
                  type="text"
                  value={editData.name}
                  onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                  className="input"
                />
                {formErrors.name && <p className="text-xs text-danger mt-1">{formErrors.name}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1.5">网站地址</label>
                <input
                  type="url"
                  value={editData.url}
                  onChange={(e) => setEditData({ ...editData, url: e.target.value })}
                  className="input"
                />
                {formErrors.url && <p className="text-xs text-danger mt-1">{formErrors.url}</p>}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">标签</label>
              <TagInput
                value={editData.tags}
                onChange={(tags) => setEditData({ ...editData, tags })}
                suggestions={allTags}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">描述</label>
              <textarea
                value={editData.description}
                onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                rows={3}
                className="input resize-none"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {!isEditing && (
        <>
          {currentSite.description && (
            <p className="text-text-secondary">{currentSite.description}</p>
          )}

          <div className="flex flex-wrap gap-2">
            {currentSite.tags.map((tag) => (
              <Badge key={tag} variant="muted">
                {tag}
              </Badge>
            ))}
          </div>

          <div className="flex items-center gap-1 border-b border-surface-border overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-text-muted hover:text-text-secondary hover:border-surface-border'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>基本信息</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-text-muted">创建时间</span>
                    <span className="text-text-primary">{formatDateLabel(currentSite.createdAt)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">最后更新</span>
                    <span className="text-text-primary">{formatDateLabel(currentSite.updatedAt)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">上次采集</span>
                    <span className="text-text-primary">
                      {currentSite.lastCrawledAt ? formatDateLabel(currentSite.lastCrawledAt) : '从未采集'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">下次采集</span>
                    <span className="text-text-primary">
                      {currentSite.nextCrawlAt ? formatDateLabel(currentSite.nextCrawlAt) : '未计划'}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>统计概览</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-text-muted">历史快照</span>
                    <span className="text-text-primary font-mono">{snapshots.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">差异记录</span>
                    <span className="text-text-primary font-mono">{diffs.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">重要变化</span>
                    <span className="text-warning font-mono">
                      {diffs.filter((d) => d.isImportant).length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">采集任务</span>
                    <span className="text-text-primary font-mono">{siteTasks.length}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>采集规则</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {currentRule && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-text-muted">采集频率</span>
                        <span className="text-text-primary">
                          {currentRule.frequency === 'hourly'
                            ? '每小时'
                            : currentRule.frequency === 'daily'
                            ? '每天'
                            : currentRule.frequency === 'weekly'
                            ? '每周'
                            : '自定义'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-muted">间隔时间</span>
                        <span className="text-text-primary font-mono">{currentRule.intervalHours} 小时</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-muted">截图</span>
                        <Badge variant={currentRule.captureScreenshot ? 'success' : 'muted'}>
                          {currentRule.captureScreenshot ? '已启用' : '已禁用'}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-muted">Cron</span>
                        <span className="text-text-primary font-mono text-xs">
                          {formatCronExpression(currentRule.frequency, currentRule.intervalHours)}
                        </span>
                      </div>
                    </>
                  )}
                </CardContent>
                <CardFooter>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Settings2 className="w-4 h-4" />}
                    onClick={() => setActiveTab('rules')}
                    className="w-full"
                  >
                    编辑规则
                  </Button>
                </CardFooter>
              </Card>
            </div>
          )}

          {activeTab === 'rules' && currentRule && (
            <Card>
              <CardHeader>
                <CardTitle>采集规则配置</CardTitle>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={isEditingRule ? <Save className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
                  onClick={isEditingRule ? handleSaveRule : () => setIsEditingRule(true)}
                >
                  {isEditingRule ? '保存规则' : '编辑规则'}
                </Button>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-text-primary mb-2">采集频率</label>
                    {isEditingRule ? (
                      <select
                        value={editRuleData?.frequency}
                        onChange={(e) =>
                          setEditRuleData({
                            ...editRuleData!,
                            frequency: e.target.value as CrawlRule['frequency'],
                          })
                        }
                        className="input"
                      >
                        <option value="hourly">每小时</option>
                        <option value="daily">每天</option>
                        <option value="weekly">每周</option>
                        <option value="custom">自定义</option>
                      </select>
                    ) : (
                      <p className="text-text-secondary">
                        {currentRule.frequency === 'hourly'
                          ? '每小时'
                          : currentRule.frequency === 'daily'
                          ? '每天'
                          : currentRule.frequency === 'weekly'
                          ? '每周'
                          : '自定义'}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text-primary mb-2">间隔小时数</label>
                    {isEditingRule ? (
                      <input
                        type="number"
                        value={editRuleData?.intervalHours}
                        onChange={(e) =>
                          setEditRuleData({ ...editRuleData!, intervalHours: parseInt(e.target.value) || 24 })
                        }
                        min={1}
                        className="input"
                      />
                    ) : (
                      <p className="text-text-secondary font-mono">{currentRule.intervalHours} 小时</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-primary mb-2">内容选择器</label>
                  {isEditingRule ? (
                    <input
                      type="text"
                      value={editRuleData?.contentSelector}
                      onChange={(e) => setEditRuleData({ ...editRuleData!, contentSelector: e.target.value })}
                      placeholder="body"
                      className="input font-mono"
                    />
                  ) : (
                    <p className="text-text-secondary font-mono">{currentRule.contentSelector || 'body'}</p>
                  )}
                  <p className="text-xs text-text-muted mt-1">CSS选择器，指定要采集的内容区域</p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isEditingRule ? editRuleData?.captureScreenshot : currentRule.captureScreenshot}
                      onChange={(e) =>
                        isEditingRule && setEditRuleData({ ...editRuleData!, captureScreenshot: e.target.checked })
                      }
                      disabled={!isEditingRule}
                      className="w-4 h-4 rounded border-surface-border bg-background-secondary text-primary focus:ring-primary/50"
                    />
                    <span className="text-sm text-text-secondary">保存截图</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isEditingRule ? editRuleData?.captureHtml : currentRule.captureHtml}
                      onChange={(e) =>
                        isEditingRule && setEditRuleData({ ...editRuleData!, captureHtml: e.target.checked })
                      }
                      disabled={!isEditingRule}
                      className="w-4 h-4 rounded border-surface-border bg-background-secondary text-primary focus:ring-primary/50"
                    />
                    <span className="text-sm text-text-secondary">保存HTML</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isEditingRule ? editRuleData?.captureText : currentRule.captureText}
                      onChange={(e) =>
                        isEditingRule && setEditRuleData({ ...editRuleData!, captureText: e.target.checked })
                      }
                      disabled={!isEditingRule}
                      className="w-4 h-4 rounded border-surface-border bg-background-secondary text-primary focus:ring-primary/50"
                    />
                    <span className="text-sm text-text-secondary">保存文本</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isEditingRule ? editRuleData?.ignoreScripts : currentRule.ignoreScripts}
                      onChange={(e) =>
                        isEditingRule && setEditRuleData({ ...editRuleData!, ignoreScripts: e.target.checked })
                      }
                      disabled={!isEditingRule}
                      className="w-4 h-4 rounded border-surface-border bg-background-secondary text-primary focus:ring-primary/50"
                    />
                    <span className="text-sm text-text-secondary">忽略脚本</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isEditingRule ? editRuleData?.ignoreStyles : currentRule.ignoreStyles}
                      onChange={(e) =>
                        isEditingRule && setEditRuleData({ ...editRuleData!, ignoreStyles: e.target.checked })
                      }
                      disabled={!isEditingRule}
                      className="w-4 h-4 rounded border-surface-border bg-background-secondary text-primary focus:ring-primary/50"
                    />
                    <span className="text-sm text-text-secondary">忽略样式</span>
                  </label>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'snapshots' && (
            <Card>
              <CardHeader>
                <CardTitle>历史快照 ({siteSnapshots.length})</CardTitle>
              </CardHeader>
              {siteSnapshots.length === 0 ? (
                <EmptyState
                  title="暂无快照"
                  description="运行采集任务后将生成页面快照"
                  action={
                    <Button variant="primary" onClick={handleRunNow} icon={<Camera className="w-4 h-4" />}>
                      立即采集
                    </Button>
                  }
                />
              ) : (
                <>
                  <DataTable
                    columns={snapshotColumns}
                    data={siteSnapshots}
                    rowKey={(row) => row.id}
                    onRowClick={(row) => setExpandedSnapshot(expandedSnapshot === row.id ? null : row.id)}
                  />
                  {expandedSnapshot && (
                    <div className="border-t border-surface-border p-4">
                      {(() => {
                        const snapshot = siteSnapshots.find((s) => s.id === expandedSnapshot);
                        if (!snapshot) return null;
                        return (
                          <div className="space-y-4">
                            <img
                              src={snapshot.screenshot}
                              alt={snapshot.title}
                              className="w-full rounded border border-surface-border max-h-96 object-contain bg-black"
                            />
                            <div>
                              <h4 className="text-sm font-medium text-text-primary mb-2">页面文本</h4>
                              <p className="text-sm text-text-secondary bg-background-secondary p-3 rounded max-h-48 overflow-y-auto">
                                {snapshot.text}
                              </p>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </>
              )}
            </Card>
          )}

          {activeTab === 'diffs' && (
            <Card>
              <CardHeader>
                <CardTitle>差异记录 ({siteDiffs.length})</CardTitle>
              </CardHeader>
              {siteDiffs.length === 0 ? (
                <EmptyState title="暂无差异记录" description="采集到内容变化后将显示在这里" />
              ) : (
                <DataTable
                  columns={diffColumns}
                  data={siteDiffs}
                  rowKey={(row) => row.id}
                  onRowClick={(row) => navigate(`/diff?siteId=${row.siteId}&diffId=${row.id}`)}
                />
              )}
            </Card>
          )}

          {activeTab === 'tasks' && (
            <Card>
              <CardHeader>
                <CardTitle>采集任务 ({siteTasks.length})</CardTitle>
                <Button variant="secondary" size="sm" icon={<Play className="w-4 h-4" />} onClick={handleRunNow}>
                  新建任务
                </Button>
              </CardHeader>
              {siteTasks.length === 0 ? (
                <EmptyState
                  title="暂无任务"
                  description="点击上方按钮创建新的采集任务"
                  action={
                    <Button variant="primary" onClick={handleRunNow} icon={<Play className="w-4 h-4" />}>
                      立即采集
                    </Button>
                  }
                />
              ) : (
                <DataTable columns={taskColumns} data={siteTasks} rowKey={(row) => row.id} />
              )}
            </Card>
          )}
        </>
      )}

      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="删除站点"
        size="sm"
      >
        <div className="p-6">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-danger/10 rounded-full flex-shrink-0">
              <AlertCircle className="w-6 h-6 text-danger" />
            </div>
            <div>
              <p className="text-text-primary font-medium mb-2">确定要删除此站点吗？</p>
              <p className="text-text-secondary text-sm">
                此操作将同时删除所有相关的采集历史、快照和告警记录，且不可恢复。
              </p>
            </div>
          </div>
        </div>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setShowDeleteConfirm(false)}>
            取消
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            删除
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
