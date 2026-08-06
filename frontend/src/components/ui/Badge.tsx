import { type ReactNode } from 'react';
import { cn } from '../../lib/utils';

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'default';

const styles: Record<BadgeVariant, string> = {
  success: 'bg-[var(--status-success-bg)] text-[var(--status-success-text)] border-[var(--status-success-border)]',
  warning: 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-[var(--status-warning-border)]',
  danger:  'bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] border-[var(--status-danger-border)]',
  info:    'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  default: 'bg-black/5 dark:bg-white/5 text-muted border-[var(--border-app)]',
};

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

export default function Badge({ variant = 'default', children, className }: BadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-mono font-semibold uppercase tracking-widest border',
      styles[variant],
      className
    )}>
      {children}
    </span>
  );
}
