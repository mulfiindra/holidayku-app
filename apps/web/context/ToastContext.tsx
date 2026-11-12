"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, "id">) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type, title, message, duration = 4000 }: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const newToast: ToastItem = { id, type, title, message, duration };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}

      {/* Floating Toast Notification Container */}
      <div
        aria-live="polite"
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-[99999] flex flex-col gap-2.5 max-w-[calc(100vw-2rem)] sm:max-w-md w-full pointer-events-none"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onClose }: { toast: ToastItem; onClose: () => void }) {
  const duration = toast.duration || 4000;

  const styleConfig = {
    success: {
      border: "border-emerald-200/90 dark:border-emerald-800/80",
      bg: "bg-white dark:bg-gray-800",
      shadow: "shadow-lg shadow-emerald-500/5 dark:shadow-black/20",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/50",
      titleColor: "text-emerald-950 dark:text-emerald-200",
      progressColor: "bg-emerald-500",
      icon: CheckCircle2,
    },
    error: {
      border: "border-red-200/90 dark:border-red-800/80",
      bg: "bg-white dark:bg-gray-800",
      shadow: "shadow-lg shadow-red-500/5 dark:shadow-black/20",
      iconBg: "bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-800/50",
      titleColor: "text-red-950 dark:text-red-200",
      progressColor: "bg-red-500",
      icon: AlertCircle,
    },
    info: {
      border: "border-orange-200/90 dark:border-orange-800/80",
      bg: "bg-white dark:bg-gray-800",
      shadow: "shadow-lg shadow-orange-500/5 dark:shadow-black/20",
      iconBg: "bg-orange-50 dark:bg-orange-950/50 text-[#EA580C] dark:text-orange-400 border border-orange-100 dark:border-orange-800/50",
      titleColor: "text-orange-950 dark:text-orange-200",
      progressColor: "bg-[#F97316]",
      icon: Info,
    },
  }[toast.type];

  const Icon = styleConfig.icon;

  return (
    <div
      role="alert"
      className={`pointer-events-auto relative overflow-hidden rounded-2xl border ${styleConfig.border} ${styleConfig.bg} ${styleConfig.shadow} p-4 transition-all animate-in fade-in slide-in-from-top-3 duration-200`}
    >
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-xl shrink-0 ${styleConfig.iconBg}`}>
          <Icon size={18} />
        </div>

        <div className="flex-1 min-w-0 pt-0.5">
          {toast.title && (
            <p className={`text-xs font-bold leading-none mb-1 ${styleConfig.titleColor}`}>
              {toast.title}
            </p>
          )}
          <p className="text-xs text-[#374151] dark:text-gray-300 leading-relaxed break-words">
            {toast.message}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Notifikasi"
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shrink-0 -mr-1 -mt-1 cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>

      {/* Auto-dismiss Animated Progress Line */}
      {duration > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gray-100 dark:bg-gray-700 overflow-hidden">
          <div
            className={`h-full ${styleConfig.progressColor}`}
            style={{
              animation: `shrinkWidth ${duration}ms linear forwards`,
            }}
          />
        </div>
      )}

      <style jsx>{`
        @keyframes shrinkWidth {
          from {
            width: 100%;
          }
          to {
            width: 0%;
          }
        }
      `}</style>
    </div>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
