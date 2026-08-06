import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from 'react';
import { type ToastMessage } from '../types';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

interface ToastContextValue {
  success: (msg: string) => void;
  error: (msg: string) => void;
  warning: (msg: string) => void;
  info: (msg: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

// Static maps — defined outside to avoid recreation on every render
const ICONS = {
  success: <CheckCircle size={16} className="text-green-400" />,
  error:   <XCircle     size={16} className="text-red-400"   />,
  warning: <AlertTriangle size={16} className="text-amber-400" />,
  info:    <Info        size={16} className="text-blue-400"  />,
};

const COLORS: Record<ToastMessage['type'], string> = {
  success: 'border-green-500/30 bg-green-500/10',
  error:   'border-red-500/30 bg-red-500/10',
  warning: 'border-amber-500/30 bg-amber-500/10',
  info:    'border-blue-500/30 bg-blue-500/10',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const add = useCallback((type: ToastMessage['type'], message: string) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Memoized so consumers don't re-render on every toast state change
  const value = useMemo<ToastContextValue>(() => ({
    success: (m) => add('success', m),
    error:   (m) => add('error', m),
    warning: (m) => add('warning', m),
    info:    (m) => add('info', m),
  }), [add]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[90vw] max-w-[400px] pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-sm
              text-sm text-slate-100 shadow-lg toast-enter
              pointer-events-auto cursor-pointer ${COLORS[t.type]}`}
            style={{ background: '#1a1d27ee' }}
            onClick={() => remove(t.id)}
          >
            {ICONS[t.type]}
            <span className="flex-1">{t.message}</span>
            <X size={14} className="text-slate-400 shrink-0" />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

