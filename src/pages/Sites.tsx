import { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Filter,
  Upload,
  Download,
  Play,
  Pause,
  Edit3,
  Trash2,
  Globe,
  Tag,
  Grid3X3,
  List,
  X,
  UploadCloud,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Badge,
  Loading,
  EmptyState,
  Modal,
  ModalFooter,
  TagInput,
  Pagination,
} from '@/components';
import { useSitesStore, useAlertsStore, useAppStore } from '@/stores';
import {
  formatTimeAgo,
  formatDateLabel,
  formatResponseTime,
  validateUrl,
  generateId,
  parseCSV,
  validateSiteImport,
  exportSites,
  downloadTemplate,
} from '@/utils';
import type { Site } from '@/types';

interface AddSiteForm {
  name: string;
  url: string;
  tags: string[];
  description: string;
}

export default function Sites() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { sites, allTags, loadSites, loadTags, createSite, removeSite, changeSiteStatus, search, filterByTag, filterByStatus } =
    useSitesStore();
  const { showToast } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [formData, setFormData] = useState<AddSiteForm>({
    name: '',
    url: '',
    tags: [],
    description: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [importData, setImportData] = useState<string>('');
  const [importPreview, setImportPreview] = useState<Site[]>([]);
  const [importErrors, setImportErrors] = useState<{ row: number; errors: string[] }[]>([]);

  const pageSize = 12;

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([loadSites(), loadTags()]);
      setIsLoading(false);
    };
    loadData();
  }, [loadSites, loadTags]);

  useEffect(() => {
    if (searchParams.get('action') === 'add') {
      setShowAddModal(true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const filteredSites = sites.filter((site) => {
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      const matchesSearch =
        site.name.toLowerCase().includes(lowerQuery) ||
        site.url.toLowerCase().includes(lowerQuery) ||
        site.description.toLowerCase().includes(lowerQuery) ||
        site.tags.some((t) => t.toLowerCase().includes(lowerQuery));
      if (!matchesSearch) return false;
    }
    if (selectedTag && !site.tags.includes(selectedTag)) return false;
    if (selectedStatus && site.status !== selectedStatus) return false;
    return true;
  });

  const paginatedSites = filteredSites.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredSites.length / pageSize);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = '站点名称不能为空';
    if (!formData.url.trim()) errors.url = 'URL不能为空';
    else if (!validateUrl(formData.url)) errors.url = 'URL格式不正确，请包含http://或https://';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddSite = async () => {
    if (!validateForm()) return;

    const result = await createSite(formData);
    if (result) {
      showToast('站点添加成功', 'success');
      setShowAddModal(false);
      setFormData({ name: '', url: '', tags: [], description: '' });
      setFormErrors({});
    } else {
      showToast('站点添加失败', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    const success = await removeSite(id);
    if (success) {
      showToast('站点已删除', 'success');
    } else {
      showToast('删除失败', 'error');
    }
    setDeleteConfirm(null);
  };

  const handleToggleStatus = async (site: Site) => {
    const newStatus = site.status === 'active' ? 'paused' : 'active';
    const success = await changeSiteStatus(site.id, newStatus);
    if (success) {
      showToast(
        `站点已${newStatus === 'active' ? '启用' : '暂停'}`,
        'success'
      );
    }
  };

  const handleImportPreview = () => {
    if (!importData.trim()) {
      setImportErrors([{ row: 0, errors: ['请粘贴CSV数据'] }]);
      return;
    }
    const parsed = parseCSV(importData);
    const { valid, invalid } = validateSiteImport(parsed);
    setImportPreview(valid);
    setImportErrors(invalid);
  };

  const handleImport = async () => {
    const results = await useSitesStore.getState().batchImport(importPreview);
    showToast(`成功导入 ${results.success} 个站点，失败 ${results.failed} 个`, results.failed > 0 ? 'warning' : 'success');
    setShowImportModal(false);
    setImportData('');
    setImportPreview([]);
    setImportErrors([]);
  };

  const handleExport = () => {
    exportSites(sites);
    showToast('导出成功', 'success');
  };

  if (isLoading) {
    return <Loading text="加载站点列表..." />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">站点清单</h1>
          <p className="text-sm text-text-muted mt-1">
            共 {filteredSites.length} 个监控站点
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            icon={<Download className="w-4 h-4" />}
            onClick={handleExport}
          >
            导出
          </Button>
          <Button
            variant="secondary"
            icon={<Upload className="w-4 h-4" />}
            onClick={() => setShowImportModal(true)}
          >
            批量导入
          </Button>
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setShowAddModal(true)}
          >
            添加站点
          </Button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="搜索站点名称、URL、标签..."
            className="w-full pl-10 pr-4 py-2 bg-surface border border-surface-border rounded text-sm text-text-primary placeholder-text-disabled focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={selectedStatus || ''}
              onChange={(e) => {
                setSelectedStatus(e.target.value || null);
                setCurrentPage(1);
              }}
              className="pl-3 pr-8 py-2 bg-surface border border-surface-border rounded text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/50 appearance-none cursor-pointer"
            >
              <option value="">全部状态</option>
              <option value="active">运行中</option>
              <option value="paused">已暂停</option>
              <option value="error">错误</option>
            </select>
            <Filter className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
          </div>

          <div className="flex items-center bg-surface border border-surface-border rounded overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 transition-colors ${
                viewMode === 'grid' ? 'bg-primary/20 text-primary' : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 transition-colors ${
                viewMode === 'list' ? 'bg-primary/20 text-primary' : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {allTags.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <Tag className="w-4 h-4 text-text-muted" />
          <button
            onClick={() => {
              setSelectedTag(null);
              setCurrentPage(1);
            }}
            className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
              selectedTag === null
                ? 'bg-primary/20 text-primary border-primary/30'
                : 'bg-surface text-text-muted border-surface-border hover:border-primary/30 hover:text-primary'
            }`}
          >
            全部
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() => {
                setSelectedTag(selectedTag === tag ? null : tag);
                setCurrentPage(1);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
                selectedTag === tag
                  ? 'bg-primary/20 text-primary border-primary/30'
                  : 'bg-surface text-text-muted border-surface-border hover:border-primary/30 hover:text-primary'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {filteredSites.length === 0 ? (
        <EmptyState
          title="没有找到站点"
          description={
            searchQuery || selectedTag || selectedStatus
              ? '尝试调整筛选条件或搜索关键词'
              : '添加您要监控的网站开始使用'
          }
          action={
            <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setShowAddModal(true)}>
              添加站点
            </Button>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {paginatedSites.map((site) => (
            <Card
              key={site.id}
              hover
              className="cursor-pointer overflow-hidden group"
              onClick={() => navigate(`/sites/${site.id}`)}
            >
              <div className="aspect-video bg-background-secondary relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <div className="flex items-center justify-between">
                    <Badge status={site.status} dot />
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={site.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleStatus(site);
                        }}
                        className="p-1.5"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Edit3 className="w-3.5 h-3.5" />}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/sites/${site.id}`);
                        }}
                        className="p-1.5"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Trash2 className="w-3.5 h-3.5 text-danger" />}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteConfirm(site.id);
                        }}
                        className="p-1.5 hover:text-danger"
                      />
                    </div>
                  </div>
                </div>
                <div className="absolute top-3 right-3">
                  <div className="w-8 h-8 rounded bg-surface/80 backdrop-blur-sm flex items-center justify-center">
                    <Globe className="w-4 h-4 text-primary" />
                  </div>
                </div>
              </div>
              <CardContent className="p-4">
                <h3 className="font-semibold text-text-primary truncate">{site.name}</h3>
                <p className="text-xs text-text-muted mt-1 truncate">{site.url}</p>
                <div className="flex flex-wrap gap-1 mt-3">
                  {site.tags.slice(0, 3).map((tag) => (
                    <Badge key={tag} variant="muted">
                      {tag}
                    </Badge>
                  ))}
                  {site.tags.length > 3 && (
                    <Badge variant="muted">+{site.tags.length - 3}</Badge>
                  )}
                </div>
                {site.lastCrawledAt && (
                  <p className="text-xs text-text-muted mt-3">
                    上次采集: {formatDateLabel(site.lastCrawledAt)}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <div className="divide-y divide-surface-border">
            {paginatedSites.map((site) => (
              <div
                key={site.id}
                className="flex items-center gap-4 p-4 hover:bg-surface-hover/30 transition-colors cursor-pointer"
                onClick={() => navigate(`/sites/${site.id}`)}
              >
                <div className="w-10 h-10 rounded bg-surface-hover flex items-center justify-center flex-shrink-0">
                  <Globe className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-text-primary">{site.name}</h3>
                    <Badge status={site.status} dot />
                  </div>
                  <p className="text-sm text-text-muted truncate mt-0.5">{site.url}</p>
                  <div className="flex items-center gap-4 mt-1">
                    <div className="flex gap-1">
                      {site.tags.slice(0, 2).map((tag) => (
                        <Badge key={tag} variant="muted" className="text-[10px]">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    {site.lastCrawledAt && (
                      <span className="text-xs text-text-disabled">
                        上次: {formatDateLabel(site.lastCrawledAt)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={site.status === 'active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleStatus(site);
                    }}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Edit3 className="w-4 h-4" />}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/sites/${site.id}`);
                    }}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash2 className="w-4 h-4 text-danger" />}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteConfirm(site.id);
                    }}
                    className="hover:text-danger"
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredSites.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      )}

      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setFormData({ name: '', url: '', tags: [], description: '' });
          setFormErrors({});
        }}
        title="添加站点"
        size="md"
      >
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">站点名称 *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="例如：My Blog"
              className="input"
            />
            {formErrors.name && <p className="text-xs text-danger mt-1">{formErrors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">网站地址 *</label>
            <input
              type="url"
              value={formData.url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              placeholder="https://example.com"
              className="input"
            />
            {formErrors.url && <p className="text-xs text-danger mt-1">{formErrors.url}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">标签</label>
            <TagInput
              value={formData.tags}
              onChange={(tags) => setFormData({ ...formData, tags })}
              suggestions={allTags}
              placeholder="输入标签后按回车添加..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="站点描述（可选）"
              rows={3}
              className="input resize-none"
            />
          </div>
        </div>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setShowAddModal(false)}>
            取消
          </Button>
          <Button variant="primary" onClick={handleAddSite}>
            添加
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        isOpen={showImportModal}
        onClose={() => {
          setShowImportModal(false);
          setImportData('');
          setImportPreview([]);
          setImportErrors([]);
        }}
        title="批量导入站点"
        size="lg"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-text-muted">
              请粘贴CSV格式的站点数据，包含列：name, url, tags, description
            </p>
            <button
              onClick={downloadTemplate}
              className="text-sm text-primary hover:text-primary-light flex items-center gap-1"
            >
              <Download className="w-4 h-4" />
              下载模板
            </button>
          </div>

          <textarea
            value={importData}
            onChange={(e) => setImportData(e.target.value)}
            placeholder="name,url,tags,description&#10;Example,https://example.com,示例;测试,示例网站"
            rows={8}
            className="input resize-none font-mono text-xs"
          />

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              icon={<UploadCloud className="w-4 h-4" />}
              onClick={handleImportPreview}
            >
              预览导入
            </Button>
            {importPreview.length > 0 && (
              <Button variant="primary" onClick={handleImport}>
                确认导入 ({importPreview.length})
              </Button>
            )}
          </div>

          {importErrors.length > 0 && (
            <div className="bg-danger/10 border border-danger/30 rounded p-3">
              <p className="text-sm font-medium text-danger mb-2">导入错误：</p>
              <ul className="text-xs text-danger space-y-1">
                {importErrors.map((err, idx) => (
                  <li key={idx}>第 {err.row} 行: {err.errors.join(', ')}</li>
                ))}
              </ul>
            </div>
          )}

          {importPreview.length > 0 && (
            <div>
              <p className="text-sm font-medium text-text-primary mb-2">
                预览 ({importPreview.length} 个站点):
              </p>
              <div className="bg-background-secondary border border-surface-border rounded max-h-48 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-surface-hover">
                    <tr>
                      <th className="px-3 py-2 text-left text-text-secondary">名称</th>
                      <th className="px-3 py-2 text-left text-text-secondary">URL</th>
                      <th className="px-3 py-2 text-left text-text-secondary">标签</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border">
                    {importPreview.slice(0, 10).map((site, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 text-text-primary">{site.name}</td>
                        <td className="px-3 py-2 text-text-secondary">{site.url}</td>
                        <td className="px-3 py-2 text-text-muted">{site.tags.join(', ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setShowImportModal(false)}>
            取消
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="删除站点"
        size="sm"
      >
        <div className="p-6">
          <p className="text-text-secondary">
            确定要删除此站点吗？此操作将同时删除所有相关的采集历史、快照和告警记录，且不可恢复。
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
