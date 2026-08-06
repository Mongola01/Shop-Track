import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}

export default function Modal({ open, onClose, title, children, className }: ModalProps) {
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center p-0 sm:p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />
      {/* Sheet / Dialog */}
      <div
        className={cn(
          'relative z-10 w-full max-w-[440px] rounded-t-lg sm:rounded-md shadow-2xl transition-colors duration-150',
          className
        )}
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-app)',
        }}
      >
        {title && (
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-app)]">
            <h3 className="font-bold text-sm text-heading tracking-wide uppercase font-mono">{title}</h3>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 text-muted hover:text-heading transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
