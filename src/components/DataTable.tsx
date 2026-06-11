import { cn } from '@/lib/utils';
import { ChevronUp, ChevronDown } from 'lucide-react';

export interface Column<T> {
  key: keyof T | string;
  title: string;
  sortable?: boolean;
  width?: string;
  className?: string;
  render?: (value: T[keyof T] | unknown, row: T, index: number) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  sortKey?: keyof T | string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: keyof T | string) => void;
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyText?: string;
  className?: string;
  headerClassName?: string;
  rowClassName?: string | ((row: T, index: number) => string);
}

export function DataTable<T extends object>({
  columns,
  data,
  sortKey,
  sortOrder,
  onSort,
  rowKey,
  onRowClick,
  emptyText = '暂无数据',
  className,
  headerClassName,
  rowClassName,
}: DataTableProps<T>) {
  const handleSort = (key: keyof T | string) => {
    if (onSort) {
      onSort(key);
    }
  };

  return (
    <div className={cn('overflow-x-auto', className)}>
      <table className="w-full border-collapse">
        <thead className={cn('bg-surface-hover', headerClassName)}>
          <tr>
            {columns.map((column) => (
              <th
                key={String(column.key)}
                className={cn(
                  'px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wider border-b border-surface-border',
                  column.sortable && 'cursor-pointer select-none hover:bg-surface',
                  column.className
                )}
                style={{ width: column.width }}
                onClick={() => column.sortable && handleSort(column.key)}
              >
                <div className="flex items-center gap-1">
                  {column.title}
                  {column.sortable && (
                    <span className="flex flex-col ml-1">
                      <ChevronUp
                        className={cn(
                          'w-3 h-3 -mb-1',
                          sortKey === column.key && sortOrder === 'asc'
                            ? 'text-primary'
                            : 'text-text-muted'
                        )}
                      />
                      <ChevronDown
                        className={cn(
                          'w-3 h-3',
                          sortKey === column.key && sortOrder === 'desc'
                            ? 'text-primary'
                            : 'text-text-muted'
                        )}
                      />
                    </span>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-12 text-center text-text-muted"
              >
                {emptyText}
              </td>
            </tr>
          ) : (
            data.map((row, index) => (
              <tr
                key={rowKey(row)}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  'border-b border-surface-border/50 hover:bg-surface-hover/50 transition-colors',
                  onRowClick && 'cursor-pointer',
                  typeof rowClassName === 'function' ? rowClassName(row, index) : rowClassName
                )}
              >
                {columns.map((column) => {
                  const value = (row as Record<string, unknown>)[column.key as string];
                  return (
                    <td
                      key={String(column.key)}
                      className={cn('px-4 py-3 text-sm text-text-secondary', column.className)}
                    >
                      {column.render ? column.render(value, row, index) : String(value ?? '-')}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
