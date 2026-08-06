import { AlertTriangle, Trash2 } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  description?: React.ReactNode;
  confirmText?: string;
  confirmVariant?: 'danger' | 'primary';
  loading?: boolean;
}

export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Delete',
  description = 'Are you sure you want to proceed with this action?',
  confirmText = 'Delete',
  confirmVariant = 'danger',
  loading = false,
}: ConfirmModalProps) {
  return (
    <Modal open={open} onClose={onClose}>
      <div className="flex flex-col gap-4 text-center items-center py-2">
        <div className="w-12 h-12 rounded-md bg-red-500/10 dark:bg-red-500/20 border border-red-500/20 text-red-600 dark:text-red-400 flex items-center justify-center">
          {confirmVariant === 'danger' ? <Trash2 size={24} /> : <AlertTriangle size={24} />}
        </div>

        <div>
          <h3 className="text-base font-bold text-heading tracking-wide uppercase font-mono">{title}</h3>
          <div className="text-xs text-muted mt-1.5 leading-relaxed max-w-[320px] mx-auto">
            {description}
          </div>
        </div>

        <div className="flex gap-3 w-full pt-2">
          <Button variant="secondary" fullWidth onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant={confirmVariant} fullWidth loading={loading} onClick={onConfirm}>
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
