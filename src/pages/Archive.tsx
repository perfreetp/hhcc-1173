import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive as ArchiveIcon,
  Search,
  Calendar,
  Globe,
  FileText,
  Image,
  Download,
  Eye,
  Filter,
  ChevronDown,
  CalendarDays,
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
import { useSnapshotsStore, useSitesStore, useAppStore } from '@/stores';
import type { Snapshot } from '@/types';
import { formatDateLabel, formatTimeAgo, exportSnapshot, generateMonthSummary } from '@/utils';

export default function Archive() {
  const navigate = useNavigate();
  const { snapshots, loadSnapshots, remove, currentSnapshot, loadSnapshot, clearCurrent } =
    useSnapshotsStore();
  const { sites, loadSites } = useSitesStore();
  const { showToast } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [siteFilter, setSiteFilter] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [viewingSnapshot, setViewingSnapshot] = useState<Snapshot | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const pageSize = 12;

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([loadSnapshots(), loadSites()]);
      setIsLoading(false);
    };
    loadData();
  }, [loadSnapshots, loadSites]);

  useEffect(() => {
    if (viewingSnapshot) {
      loadSnapshot(viewingSnapshot.id);
    }
  }, [viewingSnapshot, loadSnapshot]);

  const getSiteName = (siteId: string) => {
    return sites.find((s) => s.id === siteId)?.name || '未知站点';
  };

  // 获取所有可用月份
  const months = Array.from(
    new Set(
      snapshots.map((s) => {
        const date = new Date(s.capturedAt);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      })
    )
  ).sort().reverse();

  const filteredSnapshots = snapshots.filter((snap) => {
    if (siteFilter && snap.siteId !== siteFilter) return false;
    if (selectedMonth) {
      const date = new Date(snap.capturedAt);
      const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (month !== selectedMonth) return false;
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const siteName = getSiteName(snap.siteId).toLowerCase();
      return (
        siteName.includes(query) ||
        snap.title?.toLowerCase().includes(query) ||
        snap.text?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const paginatedSnapshots = filteredSnapshots.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredSnapshots.length / pageSize);

  const handleExport = (snapshot: Snapshot) => {
    exportSnapshot(snapshot, getSiteName(snapshot.siteId));
    showToast('导出成功', 'success');
  };

  const handleDelete = async (id: string) => {
    const success = await remove(id);
    if (success) {
      showToast('快照已删除', 'success');
    }
    setDeleteConfirm(null);
    setViewingSnapshot(null);
  };

  const handleGenerateSummary = async () => {
    if (!selectedMonth) {
      showToast('请先选择月份', 'warning');
      return;
    }
    const [year, month] = selectedMonth.split('-').map(Number);
    const summary = generateMonthSummary(snapshots, sites, year, month);
    showToast(`已生成 ${selectedMonth} 月度摘要`, 'success');
    navigate('/archive/summary', { state: { summary, year, month } });
  };

  if (isLoading) {
    return <Loading text="加载档案库..." />;
  }

  const columns: Column<Snapshot>[] = [
    {
      key: 'screenshot',
      title: '预览',
      render: (value) => (
        <img
          src={value as string}
          alt="截图"
          className="w-20 h-12 object-cover rounded border border-surface-border bg-black"
        />
      ),
    },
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
            <p className="text-xs text-text-muted truncate max-w-xs">
              {row.title}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'capturedAt',
      title: '采集时间',
      sortable: true,
      render: (value) => (
        <div>
          <p className="text-sm text-text-primary">{formatDateLabel(value as Date)}</p>
          <p className="text-xs text-text-muted">{formatTimeAgo(value as Date)}</p>
        </div>
      ),
    },
    {
      key: 'type',
      title: '内容',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          {row.screenshot && (
            <span title="包含截图">
              <Image className="w-4 h-4 text-success" />
            </span>
          )}
          {row.html && (
            <span title="包含HTML">
              <FileText className="w-4 h-4 text-primary" />
            </span>
          )}
          {row.text && (
            <span title="包含文本">
              <FileText className="w-4 h-4 text-warning" />
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            icon={<Eye className="w-4 h-4" />}
            onClick={() => setViewingSnapshot(row)}
            title="查看详情"
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<Download className="w-4 h-4" />}
            onClick={() => handleExport(row)}
            title="导出"
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<FileText className="w-4 h-4" />}
            onClick={() =>
              navigate(`/diff?siteId=${row.siteId}&snapshotId=${row.id}`)
            }
            title="对比"
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">档案库</h1>
          <p className="text-sm text-text-muted mt-1">
            共 {snapshots.length} 份历史快照
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="搜索标题或内容..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-9 pr-4 py-2 bg-surface border border-surface-border rounded text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/50 w-64"
            />
          </div>
          <Button
            variant="primary"
            icon={<CalendarDays className="w-4 h-4" />}
            onClick={handleGenerateSummary}
            disabled={!selectedMonth}
          >
            生成月度摘要
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <select
          value={siteFilter || ''}
          onChange={(e) => {
            setSiteFilter(e.target.value || null);
            setCurrentPage(1);
          }}
          className="px-3 py-2 bg-surface border border-surface-border rounded text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
        >
          <option value="">全部站点</option>
          {sites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.name}
            </option>
          ))}
        </select>

        <div className="relative">
          <button
            onClick={(e) => {
              e.currentTarget.nextElementSibling?.classList.toggle('hidden');
            }}
            className="flex items-center gap-2 px-3 py-2 bg-surface border border-surface-border rounded text-sm text-text-primary hover:border-primary/50 transition-colors"
          >
            <Calendar className="w-4 h-4" />
            <span>{selectedMonth || '选择月份'}</span>
            <ChevronDown className="w-4 h-4" />
          </button>
          <div className="hidden absolute top-full left-0 mt-1 bg-surface border border-surface-border rounded shadow-lg z-10 max-h-60 overflow-y-auto">
            <button
              onClick={() => {
                setSelectedMonth(null);
                setCurrentPage(1);
                document.querySelector('.hidden + div')?.classList.add('hidden');
              }}
              className="w-full px-4 py-2 text-left text-sm text-text-secondary hover:bg-surface-hover transition-colors"
            >
              全部时间
            </button>
            {months.map((month) => (
              <button
                key={month}
                onClick={() => {
                  setSelectedMonth(month);
                  setCurrentPage(1);
                }}
                className={`w-full px-4 py-2 text-left text-sm transition-colors ${
                  selectedMonth === month
                    ? 'bg-primary/20 text-primary'
                    : 'text-text-secondary hover:bg-surface-hover'
                }`}
              >
                {month}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1" />

        <span className="text-sm text-text-muted">
          显示 {filteredSnapshots.length} 条记录
        </span>
      </div>

      <Card>
        {filteredSnapshots.length === 0 ? (
          <EmptyState
            title="暂无快照"
            description="采集的网站快照将保存在这里"
            action={
              <Button
                variant="primary"
                icon={<ArchiveIcon className="w-4 h-4" />}
                onClick={() => navigate('/sites')}
              >
                开始采集
              </Button>
            }
          />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={paginatedSnapshots}
              rowKey={(row) => row.id}
              onRowClick={(row) => setViewingSnapshot(row)}
            />
            {totalPages > 1 && (
              <div className="px-4">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredSnapshots.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </>
        )}
      </Card>

      <Modal
        isOpen={!!viewingSnapshot}
        onClose={() => {
          setViewingSnapshot(null);
          clearCurrent();
        }}
        title="快照详情"
        size="xl"
      >
        {viewingSnapshot && (
          <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Globe className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium text-text-primary">
                    {getSiteName(viewingSnapshot.siteId)}
                  </h3>
                  <p className="text-sm text-text-muted">
                    {formatDateLabel(viewingSnapshot.capturedAt)}
                  </p>
                </div>
              </div>
              <Badge variant="muted">ID: {viewingSnapshot.id}</Badge>
            </div>

            {viewingSnapshot.title && (
              <div className="p-4 bg-background-secondary rounded">
                <p className="text-xs text-text-muted mb-1">页面标题</p>
                <p className="text-lg font-medium text-text-primary">
                  {viewingSnapshot.title}
                </p>
              </div>
            )}

            {viewingSnapshot.screenshot && (
              <div>
                <p className="text-sm text-text-muted mb-2 flex items-center gap-2">
                  <Image className="w-4 h-4" />
                  页面截图
                </p>
                <img
                  src={viewingSnapshot.screenshot}
                  alt="页面截图"
                  className="w-full rounded border border-surface-border bg-black"
                />
              </div>
            )}

            {viewingSnapshot.text && (
              <div>
                <p className="text-sm text-text-muted mb-2 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  页面文本
                </p>
                <div className="p-4 bg-background-secondary rounded max-h-60 overflow-y-auto">
                  <pre className="text-sm text-text-secondary whitespace-pre-wrap font-sans">
                    {viewingSnapshot.text}
                  </pre>
                </div>
              </div>
            )}

            {viewingSnapshot.meta && (
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(viewingSnapshot.meta).map(([key, value]) => (
                  <div key={key}>
                    <p className="text-xs text-text-muted mb-1">{key}</p>
                    <p className="text-sm text-text-primary">{String(value)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <ModalFooter>
          <Button
            variant="ghost"
            onClick={() => {
              setViewingSnapshot(null);
              clearCurrent();
            }}
          >
            关闭
          </Button>
          {viewingSnapshot && (
            <>
              <Button variant="secondary" onClick={() => handleExport(viewingSnapshot)}>
                导出
              </Button>
              <Button
                variant="danger"
                onClick={() => setDeleteConfirm(viewingSnapshot.id)}
              >
                删除
              </Button>
            </>
          )}
        </ModalFooter>
      </Modal>

      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="删除快照"
        size="sm"
      >
        <div className="p-6">
          <p className="text-text-secondary">
            确定要删除这份快照吗？删除后无法恢复。
          </p>
        </div>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setDeleteConfirm(null)}>
            取消
          </Button>
          <Button variant="danger" onClick={() => deleteConfirm && handleDelete(deleteConfirm)}>
            删除
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
