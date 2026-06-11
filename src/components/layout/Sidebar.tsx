import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Globe,
  Settings2,
  Camera,
  GitCompare,
  Bell,
  Archive,
  FileText,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAppStore } from '@/stores';
import { useAlertsStore } from '@/stores';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/', label: '仪表盘', icon: LayoutDashboard },
  { path: '/sites', label: '站点清单', icon: Globe },
  { path: '/rules', label: '采集规则', icon: Settings2 },
  { path: '/tasks', label: '截图任务', icon: Camera },
  { path: '/diff', label: '差异查看', icon: GitCompare },
  { path: '/alerts', label: '告警中心', icon: Bell },
  { path: '/archive', label: '档案库', icon: Archive },
  { path: '/logs', label: '运行日志', icon: FileText },
];

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useAppStore();
  const { unreadCount } = useAlertsStore();

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen bg-surface border-r border-surface-border transition-all duration-300',
        sidebarCollapsed ? 'w-16' : 'w-64'
      )}
    >
      <div className="flex items-center justify-between h-16 px-4 border-b border-surface-border">
        {!sidebarCollapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center">
              <Archive className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-text-primary">网站档案馆</span>
          </div>
        )}
        {sidebarCollapsed && (
          <div className="w-8 h-8 mx-auto rounded bg-primary flex items-center justify-center">
            <Archive className="w-5 h-5 text-white" />
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded hover:bg-surface-hover text-text-muted transition-colors"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      <nav className="p-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const hasBadge = item.path === '/alerts' && unreadCount > 0;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded transition-all duration-200 group',
                  isActive
                    ? 'bg-primary/15 text-primary border-l-2 border-primary'
                    : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary border-l-2 border-transparent'
                )
              }
              title={sidebarCollapsed ? item.label : undefined}
            >
              <div className="relative flex-shrink-0">
                <Icon className="w-5 h-5" />
                {hasBadge && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-danger text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </div>
              {!sidebarCollapsed && (
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {!sidebarCollapsed && (
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-surface-border">
          <div className="bg-background-secondary rounded p-3">
            <p className="text-xs text-text-muted mb-1">快捷操作</p>
            <div className="flex gap-2">
              <button
                onClick={() => window.location.href = '/sites?action=add'}
                className="flex-1 text-xs bg-primary/20 text-primary py-1.5 rounded hover:bg-primary/30 transition-colors"
              >
                添加站点
              </button>
              <button
                onClick={() => window.location.href = '/tasks?action=run'}
                className="flex-1 text-xs bg-success/20 text-success py-1.5 rounded hover:bg-success/30 transition-colors"
              >
                立即采集
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
