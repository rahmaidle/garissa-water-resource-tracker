import { createContext, useCallback, useContext, useRef, useState, ReactNode } from 'react';
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: number;
  variant: ToastVariant;
  title: string;
  message?: string;
}

interface ToastContextValue {
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const VARIANT_STYLES: Record<ToastVariant, { icon: typeof CheckCircle2; iconClass: string; barClass: string }> = {
  success: { icon: CheckCircle2, iconClass: 'text-emerald-600', barClass: 'bg-emerald-500' },
  error: { icon: XCircle, iconClass: 'text-red-600', barClass: 'bg-red-500' },
  info: { icon: Info, iconClass: 'text-navy-600', barClass: 'bg-navy-500' },
  warning: { icon: AlertTriangle, iconClass: 'text-clay-600', barClass: 'bg-clay-500' },
};

const AUTO_DISMISS_MS = 4500;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((variant: ToastVariant, title: string, message?: string) => {
    const id = nextId.current++;
    setToasts((prev) => [...prev, { id, variant, title, message }]);
    setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
  }, [dismiss]);

  const value: ToastContextValue = {
    success: (title, message) => push('success', title, message),
    error: (title, message) => push('error', title, message),
    info: (title, message) => push('info', title, message),
    warning: (title, message) => push('warning', title, message),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-full max-w-sm" aria-live="polite" aria-atomic="true">
        {toasts.map((t) => {
          const { icon: Icon, iconClass, barClass } = VARIANT_STYLES[t.variant];
          return (
            <div
              key={t.id}
              role="status"
              className="relative flex items-start gap-3 overflow-hidden rounded-xl border border-surface-200 bg-white p-4 pr-9 shadow-popover animate-slide-in-right"
            >
              <span className={`absolute left-0 top-0 h-full w-1 ${barClass}`} />
              <Icon size={19} className={`shrink-0 mt-0.5 ${iconClass}`} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{t.title}</p>
                {t.message && <p className="text-sm text-surface-500 mt-0.5">{t.message}</p>}
              </div>
              <button
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="absolute right-2.5 top-2.5 text-surface-400 hover:text-ink"
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
