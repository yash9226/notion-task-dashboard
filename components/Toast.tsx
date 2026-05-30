"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { AlertIcon, CheckIcon, XIcon } from "@/components/Icons";
import { cx } from "@/lib/utils";

type ToastType = "success" | "error" | "info";

interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  toast: (input: { type: ToastType; message: string }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/** Access the toast trigger. Must be used within <ToastProvider>. */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}

const AUTO_DISMISS_MS = 4000;

/** Global toast provider — renders a fixed, accessible toast stack. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback<ToastContextValue["toast"]>(
    ({ type, message }) => {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 print:hidden"
      >
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const styles: Record<ToastType, { ring: string; icon: ReactNode }> = {
    success: {
      ring: "border-emerald-200 dark:border-emerald-900/50",
      icon: (
        <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
          <CheckIcon className="h-4 w-4" />
        </span>
      ),
    },
    error: {
      ring: "border-rose-200 dark:border-rose-900/50",
      icon: (
        <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
          <AlertIcon className="h-4 w-4" />
        </span>
      ),
    },
    info: {
      ring: "border-slate-200 dark:border-slate-700",
      icon: (
        <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
          <AlertIcon className="h-4 w-4" />
        </span>
      ),
    },
  };

  const s = styles[toast.type];

  return (
    <div
      role="status"
      className={cx(
        "pointer-events-auto flex animate-fade-in items-start gap-3 rounded-xl border bg-white px-4 py-3 shadow-lg dark:bg-slate-900",
        s.ring,
      )}
    >
      {s.icon}
      <p className="flex-1 pt-0.5 text-sm text-slate-700 dark:text-slate-200">{toast.message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="flex-none rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
      >
        <XIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
