import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  change?: number;
  trend?: 'up' | 'down' | 'neutral';
  color?: 'primary' | 'success' | 'warning' | 'danger';
  className?: string;
}

const colorClasses = {
  primary: 'text-primary bg-primary/10',
  success: 'text-success bg-success/10',
  warning: 'text-warning bg-warning/10',
  danger: 'text-danger bg-danger/10',
};

export function StatCard({
  title,
  value,
  icon: Icon,
  change,
  trend = 'neutral',
  color = 'primary',
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'bg-surface border border-surface-border rounded p-5 shadow-card hover:shadow-glow transition-all duration-200',
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-text-muted mb-1">{title}</p>
          <p className="text-2xl font-bold text-text-primary font-mono">{value}</p>
          {change !== undefined && (
            <div
              className={cn(
                'flex items-center gap-1 mt-2 text-xs font-medium',
                trend === 'up'
                  ? 'text-success'
                  : trend === 'down'
                  ? 'text-danger'
                  : 'text-text-muted'
              )}
            >
              {trend === 'up' ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : trend === 'down' ? (
                <ArrowDownRight className="w-3.5 h-3.5" />
              ) : (
                <Minus className="w-3.5 h-3.5" />
              )}
              {change > 0 ? '+' : ''}
              {change}% 较上周
            </div>
          )}
        </div>
        <div
          className={cn(
            'p-3 rounded-lg',
            colorClasses[color]
          )}
        >
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}
