import { createContext, useCallback, useContext, useState, ReactNode } from 'react';
import { AlertTriangle, HelpCircle } from 'lucide-react';

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | undefined>(undefined);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const confirm = useCallback<ConfirmFn>((options) => {
    return new Promise<boolean>((resolve) => {
      setPending({ ...options, resolve });
    });
  }, []);

  function handleChoice(result: boolean) {
    pending?.resolve(result);
    setPending(null);
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4 animate-fade-in"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <div className="card w-full max-w-sm p-6 animate-scale-in">
            <div className="flex items-start gap-3">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${pending.danger ? 'bg-red-50' : 'bg-navy-50'}`}>
                {pending.danger
                  ? <AlertTriangle size={20} className="text-red-600" />
                  : <HelpCircle size={20} className="text-navy-600" />}
              </div>
              <div>
                <h2 id="confirm-dialog-title" className="font-semibold text-ink">{pending.title}</h2>
                {pending.message && <p className="text-sm text-surface-500 mt-1">{pending.message}</p>}
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button className="btn-secondary" onClick={() => handleChoice(false)} autoFocus>
                {pending.cancelLabel || 'Cancel'}
              </button>
              <button
                className={pending.danger ? 'btn-danger' : 'btn-primary'}
                onClick={() => handleChoice(true)}
              >
                {pending.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider');
  return ctx;
}
