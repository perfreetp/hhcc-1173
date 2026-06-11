import { Bell, RefreshCw, Settings, Search } from 'lucide-react';
import { useAppStore, useAlertsStore } from '@/stores';
import { formatTimeAgo } from '@/utils';
import { useEffect, useState } from 'react';

export function Header() {
  const { showToast } = useAppStore();
  const { alerts, loadAlerts, unreadCount, markAllRead } = useAlertsStore();
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleRefresh = () => {
    window.location.reload();
    showToast('页面已刷新', 'success');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/archive?q=${encodeURIComponent(searchQuery)}`;
    }
  };

  return (
    <header className="h-16 bg-surface/80 backdrop-blur-sm border-b border-surface-border flex items-center justify-between px-6 sticky top-0 z-30">
      <div className="flex items-center gap-4 flex-1 max-w-xl">
        <form onSubmit={handleSearch} className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索站点、快照、历史版本..."
            className="w-full pl-10 pr-4 py-2 bg-background-secondary border border-surface-border rounded text-sm text-text-primary placeholder-text-disabled focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
          />
        </form>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleRefresh}
          className="p-2 rounded hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors"
          title="刷新数据"
        >
          <RefreshCw className="w-5 h-5" />
        </button>

        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors relative"
            title="通知"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-danger text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-surface border border-surface-border rounded shadow-lg z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-surface-border">
                <h3 className="font-medium text-text-primary">通知</h3>
                {unreadCount > 0 && (
                  <button
                    onClick={() => {
                      markAllRead();
                      showToast('已全部标记为已读', 'success');
                    }}
                    className="text-xs text-primary hover:text-primary-light"
                  >
                    全部已读
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {alerts.slice(0, 8).length === 0 ? (
                  <div className="p-8 text-center text-text-muted">
                    <Bell className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">暂无通知</p>
                  </div>
                ) : (
                  alerts.slice(0, 8).map((alert) => (
                    <div
                      key={alert.id}
                      className={`px-4 py-3 border-b border-surface-border/50 hover:bg-surface-hover transition-colors cursor-pointer ${
                        !alert.isRead ? 'bg-primary/5' : ''
                      }`}
                      onClick={() => {
                        markAllRead(alert.siteId);
                        setShowNotifications(false);
                        window.location.href = `/alerts?id=${alert.id}`;
                      }}
                    >
                      <div className="flex items-start gap-2">
                        <span
                          className={`w-2 h-2 mt-1.5 rounded-full flex-shrink-0 ${
                            alert.level === 'critical'
                              ? 'bg-danger animate-pulse'
                              : alert.level === 'warning'
                              ? 'bg-warning'
                              : 'bg-primary'
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-text-primary truncate">{alert.message}</p>
                          <p className="text-xs text-text-muted mt-0.5">
                            {formatTimeAgo(alert.createdAt)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="px-4 py-2 border-t border-surface-border">
                <button
                  onClick={() => {
                    setShowNotifications(false);
                    window.location.href = '/alerts';
                  }}
                  className="w-full text-xs text-primary hover:text-primary-light py-1 text-center"
                >
                  查看全部通知
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          className="p-2 rounded hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors"
          title="设置"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
