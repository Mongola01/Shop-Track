import { type ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export default function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16 px-4 text-center', className)}>
      {icon && (
        <div className="mb-4 p-3 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-app)] text-muted">
          {icon}
        </div>
      )}
      <p className="text-xs font-mono uppercase tracking-widest font-semibold text-heading mb-1">
        {title}
      </p>
      {description && (
        <p className="text-xs text-muted max-w-[260px] leading-relaxed mb-4">
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
