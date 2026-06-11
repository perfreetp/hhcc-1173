import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hover?: boolean;
  bordered?: boolean;
}

export function Card({ className, hover = false, bordered = true, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'bg-surface rounded shadow-card transition-all duration-200',
        bordered && 'border border-surface-border',
        hover && 'hover:shadow-glow hover:-translate-y-0.5 cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}

export function CardHeader({ className, children, ...props }: CardHeaderProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between px-4 py-3 border-b border-surface-border',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  icon?: React.ReactNode;
}

export function CardTitle({ className, children, icon, ...props }: CardTitleProps) {
  return (
    <h3
      className={cn('text-base font-semibold text-text-primary flex items-center gap-2', className)}
      {...props}
    >
      {icon}
      {children}
    </h3>
  );
}

interface CardContentProps extends React.HTMLAttributes<HTMLDivElement> {}

export function CardContent({ className, children, ...props }: CardContentProps) {
  return (
    <div className={cn('p-4', className)} {...props}>
      {children}
    </div>
  );
}

interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

export function CardFooter({ className, children, ...props }: CardFooterProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between px-4 py-3 border-t border-surface-border',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
