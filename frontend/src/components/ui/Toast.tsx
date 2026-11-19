import { AlertCircle, CheckCircle2, Info, X, type LucideIcon } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type ToastTone = 'success' | 'info' | 'danger';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const toneStyles: Record<ToastTone, { wrapper: string; iconClass: string; icon: LucideIcon }> = {
  success: {
    wrapper: 'border-green-200 bg-green-50 text-green-800',
    iconClass: 'text-green-700',
    icon: CheckCircle2
  },
  info: {
    wrapper: 'border-blue-200 bg-blue-50 text-blue-800',
    iconClass: 'text-blue-700',
    icon: Info
  },
  danger: {
    wrapper: 'border-red-200 bg-red-50 text-red-800',
    iconClass: 'text-red-700',
    icon: AlertCircle
  }
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const timers = useRef<number[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = ++nextId.current;
    setToasts((previous) => [...previous, { id, message, tone }].slice(-4));

    const timer = window.setTimeout(() => dismiss(id), 3200);
    timers.current.push(timer);
  }, [dismiss]);

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((toast) => {
          const style = toneStyles[toast.tone];
          const Icon = style.icon;

          return (
            <div
              key={toast.id}
              role={toast.tone === 'danger' ? 'alert' : 'status'}
              className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-3 shadow-lg ${style.wrapper}`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconClass}`} />
              <p className="flex-1 text-xs font-semibold leading-5">{toast.message}</p>
              <button
                type="button"
                aria-label="Dismiss notification"
                className="rounded-md p-0.5 opacity-60 transition hover:bg-black/5 hover:opacity-100"
                onClick={() => dismiss(toast.id)}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
}
