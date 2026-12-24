import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, Info, X, XCircle } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (type, message, title = '') => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, type, message, title }]);
      setTimeout(() => remove(id), 4500);
    },
    [remove]
  );

  const toast = {
    success: (message, title = 'Success') => push('success', message, title),
    error: (message, title = 'Error') => push('error', message, title),
    warning: (message, title = 'Warning') => push('warning', message, title),
    info: (message, title = 'Info') => push('info', message, title),
  };

  const iconFor = (type) => {
    if (type === 'success') return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
    if (type === 'error') return <XCircle className="h-5 w-5 text-rose-600" />;
    if (type === 'warning') return <AlertTriangle className="h-5 w-5 text-amber-600" />;
    return <Info className="h-5 w-5 text-navy-600" />;
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed left-4 right-4 top-16 z-[100] mx-auto flex max-w-sm flex-col gap-2 sm:left-auto sm:right-4 sm:mx-0 sm:w-full">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-elevated"
            role="status"
          >
            <div className="mt-0.5 shrink-0">{iconFor(t.type)}</div>
            <div className="min-w-0 flex-1">
              {t.title && <p className="text-xs font-bold text-slate-900">{t.title}</p>}
              <p className="text-sm text-slate-600">{t.message}</p>
            </div>
            <button
              onClick={() => remove(t.id)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
