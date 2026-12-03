"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  tone: ToastTone;
  text: string;
}

interface ToastApi {
  show: (text: string, tone?: ToastTone) => void;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const TOAST_TTL = 5000;

const toneMeta = {
  success: {
    role: "status",
    icon: CheckCircle2,
    className: "border-success/30 bg-success-soft text-success",
  },
  error: {
    role: "alert",
    icon: XCircle,
    className: "border-danger/30 bg-danger-soft text-danger",
  },
  info: {
    role: "status",
    icon: Info,
    className: "border-line bg-surface text-espresso",
  },
} as const;

/** Всплывающие уведомления приложения */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  // Таймеры держим в ref, чтобы снять их при размонтировании
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const show = useCallback(
    (text: string, tone: ToastTone = "info") => {
      const id = Date.now() + Math.random();
      setToasts((current) => [...current, { id, tone, text }]);
      timers.current.set(
        id,
        window.setTimeout(() => dismiss(id), TOAST_TTL),
      );
    },
    [dismiss],
  );

  useEffect(() => {
    const active = timers.current;
    return () => {
      active.forEach((timer) => window.clearTimeout(timer));
      active.clear();
    };
  }, []);

  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-toast grid w-full max-w-sm gap-2">
        {toasts.map((toast) => {
          const meta = toneMeta[toast.tone];
          const Icon = meta.icon;
          return (
            <div
              key={toast.id}
              role={meta.role}
              className={cn(
                "animate-toast-in pointer-events-auto flex items-start gap-2.5",
                "rounded-card border px-4 py-3 text-sm shadow-pop",
                meta.className,
              )}
            >
              <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="flex-1">{toast.text}</span>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Закрыть уведомление"
                className="rounded-control p-0.5 opacity-70 transition-opacity hover:opacity-100"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

/** Доступ к уведомлениям из любого клиентского компонента */
export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast должен вызываться внутри ToastProvider");
  return context;
}
