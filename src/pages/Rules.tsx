import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings2, Plus, Edit3, Globe, Clock, Camera, FileText, Play } from 'lucide-react';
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
} from '@/components';
import { useSitesStore } from '@/stores';
import type { Site, CrawlRule } from '@/types';
import { formatCronExpression } from '@/utils';

export default function Rules() {
  const navigate = useNavigate();
  const { sites, loadSites, allTags, loadTags } = useSitesStore();
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([loadSites(), loadTags()]);
      setIsLoading(false);
    };
    loadData();
  }, [loadSites, loadTags]);

  const filteredSites = selectedTag
    ? sites.filter((s) => s.tags.includes(selectedTag))
    : sites;

  if (isLoading) {
    return <Loading text="加载采集规则..." />;
  }

  const columns: Column<Site>[] = [
    {
      key: 'name',
      title: '站点',
      sortable: true,
      render: (_, row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-surface-hover flex items-center justify-center flex-shrink-0">
            <Globe className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-text-primary">{row.name}</p>
            <p className="text-xs text-text-muted truncate max-w-xs">{row.url}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'frequency',
      title: '采集频率',
      sortable: true,
      render: (_, row) => {
        const rule = row as Site & { rule?: CrawlRule };
        return (
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-text-muted" />
            <span className="text-text-primary">
              {rule.rule?.frequency === 'hourly'
                ? '每小时'
                : rule.rule?.frequency === 'daily'
                ? '每天'
                : rule.rule?.frequency === 'weekly'
                ? '每周'
                : '自定义'}
            </span>
            {rule.rule && (
              <Badge variant="muted" className="font-mono text-[10px]">
                {formatCronExpression(rule.rule.frequency, rule.rule.intervalHours)}
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      key: 'intervalHours',
      title: '间隔',
      render: (_, row) => {
        const rule = row as Site & { rule?: CrawlRule };
        return (
          <span className="text-text-primary font-mono">
            {rule.rule?.intervalHours || 24}h
          </span>
        );
      },
    },
    {
      key: 'captureScreenshot',
      title: '截图',
      render: (_, row) => {
        const rule = row as Site & { rule?: CrawlRule };
        return (
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Camera
                className={`w-4 h-4 ${
                  rule.rule?.captureScreenshot ? 'text-success' : 'text-text-muted'
                }`}
              />
            </span>
            <span className="flex items-center gap-1">
              <FileText
                className={`w-4 h-4 ${
                  rule.rule?.captureHtml ? 'text-success' : 'text-text-muted'
                }`}
              />
            </span>
          </div>
        );
      },
    },
    {
      key: 'status',
      title: '状态',
      sortable: true,
      render: (value) => <Badge status={value as string} dot />,
    },
    {
      key: 'actions',
      title: '操作',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            icon={<Play className="w-4 h-4" />}
            onClick={() => navigate(`/sites/${row.id}?action=crawl`)}
            title="立即采集"
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<Edit3 className="w-4 h-4" />}
            onClick={() => navigate(`/sites/${row.id}?tab=rules`)}
            title="编辑规则"
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">采集规则</h1>
          <p className="text-sm text-text-muted mt-1">
            管理各站点的采集频率和内容规则
          </p>
        </div>
        <Button
          variant="primary"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => navigate('/sites?action=add')}
        >
          新建站点
        </Button>
      </div>

      {allTags.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setSelectedTag(null)}
            className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
              selectedTag === null
                ? 'bg-primary/20 text-primary border-primary/30'
                : 'bg-surface text-text-muted border-surface-border hover:border-primary/30 hover:text-primary'
            }`}
          >
            全部 ({sites.length})
          </button>
          {allTags.map((tag) => {
            const count = sites.filter((s) => s.tags.includes(tag)).length;
            return (
              <button
                key={tag}
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
                  selectedTag === tag
                    ? 'bg-primary/20 text-primary border-primary/30'
                    : 'bg-surface text-text-muted border-surface-border hover:border-primary/30 hover:text-primary'
                }`}
              >
                {tag} ({count})
              </button>
            );
          })}
        </div>
      )}

      <Card>
        {filteredSites.length === 0 ? (
          <EmptyState
            title="暂无采集规则"
            description="添加站点后将自动创建默认采集规则"
            action={
              <Button
                variant="primary"
                icon={<Plus className="w-4 h-4" />}
                onClick={() => navigate('/sites?action=add')}
              >
                添加站点
              </Button>
            }
          />
        ) : (
          <DataTable
            columns={columns}
            data={filteredSites.map((site) => ({
              ...site,
              rule: useSitesStore.getState().currentRule,
            }))}
            rowKey={(row) => row.id}
            onRowClick={(row) => navigate(`/sites/${row.id}?tab=rules`)}
          />
        )}
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>快速配置</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-background-secondary rounded border border-surface-border">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-primary/10 rounded-lg flex-shrink-0">
                  <Clock className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-medium text-text-primary">频率说明</h4>
                  <p className="text-sm text-text-muted mt-1">
                    每小时：每小时采集一次<br />
                    每天：每天0点采集一次<br />
                    每周：每周日0点采集一次<br />
                    自定义：按指定间隔小时数采集
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 bg-background-secondary rounded border border-surface-border">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-success/10 rounded-lg flex-shrink-0">
                  <Settings2 className="w-5 h-5 text-success" />
                </div>
                <div>
                  <h4 className="font-medium text-text-primary">内容选择器</h4>
                  <p className="text-sm text-text-muted mt-1">
                    使用CSS选择器指定要采集的内容区域，默认为body。
                    可以设置为类似 .article-content 或 #main 的选择器来只采集特定区域。
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>采集选项</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { icon: Camera, label: '整页截图', desc: '保存完整页面截图用于视觉对比' },
              { icon: FileText, label: 'HTML源码', desc: '保存完整HTML源代码' },
              { icon: FileText, label: '纯文本内容', desc: '提取页面文本内容用于差异对比' },
            ].map((item, index) => (
              <div key={index} className="flex items-center gap-3 p-3 bg-background-secondary rounded">
                <item.icon className="w-5 h-5 text-primary flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-text-primary">{item.label}</p>
                  <p className="text-xs text-text-muted">{item.desc}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
