import { cn } from '@/lib/utils';
import { getStatusColor, getStatusLabel } from '@/utils';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'muted' | 'custom';
  color?: string;
  status?: string;
  dot?: boolean;
  size?: 'sm' | 'md';
}

const variants = {
  primary: 'bg-primary/20 text-primary border-primary/30',
  success: 'bg-success/20 text-success border-success/30',
  warning: 'bg-warning/20 text-warning border-warning/30',
  danger: 'bg-danger/20 text-danger border-danger/30',
  muted: 'bg-surface-hover text-text-muted border-surface-border',
};

const sizes = {
  sm: 'px-1.5 py-0.5 text-[10px]',
  md: 'px-2 py-0.5 text-xs',
};

export function Badge({
  className,
  variant = 'muted',
  color,
  status,
  dot = false,
  size = 'md',
  children,
  ...props
}: BadgeProps) {
  if (status) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 font-medium rounded border',
          sizes[size],
          variants[variant],
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className={cn('w-1.5 h-1.5 rounded-full', getStatusColor(status))}
          />
        )}
        {getStatusLabel(status)}
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded border',
        sizes[size],
        variant !== 'custom' ? variants[variant] : color,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
