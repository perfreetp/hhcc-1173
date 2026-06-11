import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  GitCompare,
  ChevronLeft,
  ChevronRight,
  Star,
  StarOff,
  Maximize2,
  Download,
  Clock,
  Globe,
  FileText,
  Image,
  Code,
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
  Modal,
  ModalFooter,
} from '@/components';
import { useDiffsStore, useSitesStore, useSnapshotsStore, useAppStore } from '@/stores';
import type { Diff, Snapshot } from '@/types';
import { formatDateLabel, formatTimeAgo, computeTextDiff } from '@/utils';

type ViewMode = 'screenshot' | 'text' | 'html';

export default function DiffView() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { diffs, loadDiffs, markImportant, importantCount, totalCount } = useDiffsStore();
  const { sites, loadSites } = useSitesStore();
  const { snapshots, loadSnapshots, currentSnapshot, compareSnapshot, loadSnapshot, setCompare, clearCurrent } =
    useSnapshotsStore();
  const { showToast } = useAppStore();

  const [isLoading, setIsLoading] = useState(true);
  const [selectedSiteFilter, setSelectedSiteFilter] = useState<string | null>(null);
  const [importantOnly, setImportantOnly] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('text');
  const [showDiffModal, setShowDiffModal] = useState<Diff | null>(null);
  const [diffViewMode, setDiffViewMode] = useState<'split' | 'unified'>('split');

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([loadDiffs(selectedSiteFilter || undefined), loadSites()]);
      setIsLoading(false);
    };
    loadData();
  }, [loadDiffs, loadSites, selectedSiteFilter]);

  useEffect(() => {
    const siteId = searchParams.get('siteId');
    const diffId = searchParams.get('diffId');
    
    if (diffId) {
      const diff = diffs.find((d) => d.id === diffId);
      if (diff) {
        setShowDiffModal(diff);
        loadSnapshot(diff.oldSnapshotId);
        loadSnapshot(diff.newSnapshotId);
        setCompare(null);
        if (diff.oldSnapshotId !== diff.newSnapshotId) {
          setCompare(snapshots.find((s) => s.id === diff.oldSnapshotId) || null);
        }
      }
    }
  }, [searchParams, diffs]);

  const filteredDiffs = diffs.filter((diff) => {
    if (selectedSiteFilter && diff.siteId !== selectedSiteFilter) return false;
    if (importantOnly && !diff.isImportant) return false;
    return true;
  });

  const handleMarkImportant = async (diff: Diff) => {
    const success = await markImportant(diff.id, !diff.isImportant);
    if (success) {
      showToast(
        diff.isImportant ? '已取消重要标记' : '已标记为重要',
        'success'
      );
    }
  };

  const handleViewDiff = async (diff: Diff) => {
    setShowDiffModal(diff);
    await Promise.all([
      loadSnapshot(diff.newSnapshotId),
      loadSnapshot(diff.oldSnapshotId),
    ]);
    const oldSnap = snapshots.find((s) => s.id === diff.oldSnapshotId);
    const newSnap = snapshots.find((s) => s.id === diff.newSnapshotId);
    setCompare(oldSnap || null);
    if (newSnap) {
      // currentSnapshot is the new one (most recent)
    }
  };

  if (isLoading) {
    return <Loading text="加载差异记录..." />;
  }

  const getSiteName = (siteId: string) => {
    return sites.find((s) => s.id === siteId)?.name || '未知站点';
  };

  const columns: Column<Diff>[] = [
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
            <p className="text-sm font-medium text-text-primary">
              {getSiteName(row.siteId)}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'diffType',
      title: '类型',
      render: (value) => (
        <Badge
          variant={
            value === 'content'
              ? 'primary'
              : value === 'title'
              ? 'warning'
              : value === 'status'
              ? 'danger'
              : 'muted'
          }
        >
          {value === 'content'
            ? '内容'
            : value === 'title'
            ? '标题'
            : value === 'status'
            ? '状态'
            : '结构'}
        </Badge>
      ),
    },
    {
      key: 'similarity',
      title: '相似度',
      sortable: true,
      render: (value) => (
        <div className="flex items-center gap-2">
          <div className="w-20 h-1.5 bg-surface-hover rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                (value as number) < 80
                  ? 'bg-danger'
                  : (value as number) < 95
                  ? 'bg-warning'
                  : 'bg-success'
              }`}
              style={{ width: `${value}%` }}
            />
          </div>
          <span
            className={`text-sm font-mono ${
              (value as number) < 80
                ? 'text-danger'
                : (value as number) < 95
                ? 'text-warning'
                : 'text-success'
            }`}
          >
            {value as number}%
          </span>
        </div>
      ),
    },
    {
      key: 'isImportant',
      title: '重要',
      render: (value, row) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleMarkImportant(row);
          }}
          className="p-1 rounded hover:bg-surface-hover transition-colors"
        >
          {value ? (
            <Star className="w-5 h-5 text-warning fill-warning" />
          ) : (
            <StarOff className="w-5 h-5 text-text-muted" />
          )}
        </button>
      ),
    },
    {
      key: 'createdAt',
      title: '时间',
      sortable: true,
      render: (value) => (
        <div className="text-sm text-text-secondary">
          {formatTimeAgo(value as Date)}
        </div>
      ),
    },
  ];

  const renderDiffContent = () => {
    if (!currentSnapshot || !compareSnapshot) return null;

    if (viewMode === 'screenshot') {
      return (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-text-muted mb-2 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              旧版本 - {formatDateLabel(compareSnapshot.capturedAt)}
            </p>
            <img
              src={compareSnapshot.screenshot}
              alt="旧版本"
              className="w-full rounded border border-surface-border bg-black"
            />
          </div>
          <div>
            <p className="text-sm text-text-muted mb-2 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              新版本 - {formatDateLabel(currentSnapshot.capturedAt)}
            </p>
            <img
              src={currentSnapshot.screenshot}
              alt="新版本"
              className="w-full rounded border border-surface-border bg-black"
            />
          </div>
        </div>
      );
    }

    if (viewMode === 'html') {
      const diffResult = computeTextDiff(
        compareSnapshot.html.substring(0, 5000),
        currentSnapshot.html.substring(0, 5000)
      );
      return (
        <div className="bg-black rounded p-4 overflow-auto max-h-96">
          <pre
            className="text-xs font-mono text-text-secondary"
            dangerouslySetInnerHTML={{ __html: diffResult.html }}
          />
        </div>
      );
    }

    const diffResult = computeTextDiff(compareSnapshot.text, currentSnapshot.text);

    if (diffViewMode === 'split') {
      return (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-text-muted mb-2 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              旧版本 - {formatDateLabel(compareSnapshot.capturedAt)}
            </p>
            <div className="bg-background-secondary rounded p-4 max-h-96 overflow-auto">
              <pre className="text-sm text-text-secondary whitespace-pre-wrap">
                {compareSnapshot.text}
              </pre>
            </div>
          </div>
          <div>
            <p className="text-sm text-text-muted mb-2 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              新版本 - {formatDateLabel(currentSnapshot.capturedAt)}
            </p>
            <div className="bg-background-secondary rounded p-4 max-h-96 overflow-auto">
              <pre className="text-sm text-text-secondary whitespace-pre-wrap">
                {currentSnapshot.text}
              </pre>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-background-secondary rounded p-4 max-h-96 overflow-auto">
        <pre
          className="text-sm font-mono whitespace-pre-wrap"
          dangerouslySetInnerHTML={{ __html: diffResult.html }}
        />
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">差异查看</h1>
          <p className="text-sm text-text-muted mt-1">
            共 {totalCount} 条差异记录，{importantCount} 条重要变化
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setImportantOnly(!importantOnly)}
            className={`px-3 py-1.5 text-sm font-medium rounded border transition-colors ${
              importantOnly
                ? 'bg-warning/20 text-warning border-warning/30'
                : 'bg-surface text-text-muted border-surface-border hover:border-warning/30 hover:text-warning'
            }`}
          >
            仅重要
          </button>
          <select
            value={selectedSiteFilter || ''}
            onChange={(e) => setSelectedSiteFilter(e.target.value || null)}
            className="px-3 py-1.5 bg-surface border border-surface-border rounded text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="">全部站点</option>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Card>
        {filteredDiffs.length === 0 ? (
          <EmptyState
            title="暂无差异记录"
            description="采集到内容变化后将显示在这里"
          />
        ) : (
          <DataTable
            columns={columns}
            data={filteredDiffs}
            rowKey={(row) => row.id}
            onRowClick={(row) => handleViewDiff(row)}
          />
        )}
      </Card>

      <Modal
        isOpen={!!showDiffModal}
        onClose={() => {
          setShowDiffModal(null);
          clearCurrent();
        }}
        title="差异对比"
        size="xl"
      >
        {showDiffModal && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-primary" />
                  <span className="font-medium text-text-primary">
                    {getSiteName(showDiffModal.siteId)}
                  </span>
                </div>
                <Badge
                  variant={
                    showDiffModal.diffType === 'content'
                      ? 'primary'
                      : 'warning'
                  }
                >
                  {showDiffModal.diffType === 'content' ? '内容差异' : '标题变化'}
                </Badge>
                <span className="text-text-muted text-sm">
                  相似度 {showDiffModal.similarity}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={
                    showDiffModal.isImportant ? (
                      <Star className="w-4 h-4 text-warning fill-warning" />
                    ) : (
                      <StarOff className="w-4 h-4" />
                    )
                  }
                  onClick={() => handleMarkImportant(showDiffModal)}
                >
                  {showDiffModal.isImportant ? '取消重要' : '标记重要'}
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2 border-b border-surface-border pb-3">
              <div className="flex bg-surface-hover rounded p-1">
                <button
                  onClick={() => setViewMode('screenshot')}
                  className={`px-3 py-1.5 text-sm rounded transition-colors flex items-center gap-2 ${
                    viewMode === 'screenshot'
                      ? 'bg-primary text-white'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Image className="w-4 h-4" />
                  截图
                </button>
                <button
                  onClick={() => setViewMode('text')}
                  className={`px-3 py-1.5 text-sm rounded transition-colors flex items-center gap-2 ${
                    viewMode === 'text'
                      ? 'bg-primary text-white'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  文本
                </button>
                <button
                  onClick={() => setViewMode('html')}
                  className={`px-3 py-1.5 text-sm rounded transition-colors flex items-center gap-2 ${
                    viewMode === 'html'
                      ? 'bg-primary text-white'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Code className="w-4 h-4" />
                  HTML
                </button>
              </div>
              {viewMode === 'text' && (
                <div className="flex bg-surface-hover rounded p-1 ml-2">
                  <button
                    onClick={() => setDiffViewMode('split')}
                    className={`px-3 py-1.5 text-sm rounded transition-colors ${
                      diffViewMode === 'split'
                        ? 'bg-primary text-white'
                        : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    分栏
                  </button>
                  <button
                    onClick={() => setDiffViewMode('unified')}
                    className={`px-3 py-1.5 text-sm rounded transition-colors ${
                      diffViewMode === 'unified'
                        ? 'bg-primary text-white'
                        : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    合并
                  </button>
                </div>
              )}
            </div>

            {showDiffModal.changes.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-text-primary">变化内容：</p>
                {showDiffModal.changes.map((change, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-background-secondary rounded border border-surface-border"
                  >
                    <p className="text-xs text-text-muted mb-1">{change.field}</p>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-text-muted mb-1">旧值</p>
                        <p className="text-danger line-through">{change.oldValue}</p>
                      </div>
                      <div>
                        <p className="text-xs text-text-muted mb-1">新值</p>
                        <p className="text-success">{change.newValue}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {renderDiffContent()}
          </div>
        )}
        <ModalFooter>
          <Button
            variant="ghost"
            onClick={() => {
              setShowDiffModal(null);
              clearCurrent();
            }}
          >
            关闭
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
