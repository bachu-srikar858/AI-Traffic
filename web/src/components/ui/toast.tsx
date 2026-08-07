"use client";

import React, { createContext, useContext, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, CheckCircle, AlertTriangle, Info, AlertCircle } from "lucide-react";

export interface ToastMessage {
  id: string;
  title?: string;
  description: string;
  variant?: "default" | "success" | "destructive" | "warning";
}

interface ToastContextType {
  toast: (message: Omit<ToastMessage, "id">) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextType>({
  toast: () => {},
  dismiss: () => {},
});

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = (message: Omit<ToastMessage, "id">) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { ...message, id }]);
    setTimeout(() => dismiss(id), 5000);
  };

  const dismiss = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full p-4 pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => {
            const variantStyles = {
              default: "border-blue-500/20 bg-slate-950/90 text-slate-100",
              success: "border-emerald-500/20 bg-slate-950/90 text-slate-100",
              destructive: "border-red-500/20 bg-slate-950/90 text-slate-100",
              warning: "border-amber-500/20 bg-slate-950/90 text-slate-100",
            };

            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 50, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.15 } }}
                className={`p-4 rounded-lg shadow-lg pointer-events-auto flex items-start justify-between border ${variantStyles[t.variant || "default"]} backdrop-blur-md`}
              >
                <div className="flex gap-3">
                  {t.variant === "success" && (
                    <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                  )}
                  {t.variant === "destructive" && (
                    <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                  )}
                  {t.variant === "warning" && (
                    <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                  )}
                  {(t.variant === "default" || !t.variant) && (
                    <Info className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
                  )}
                  <div>
                    {t.title && <h4 className="font-semibold text-sm">{t.title}</h4>}
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{t.description}</p>
                  </div>
                </div>
                <button
                  onClick={() => dismiss(t.id)}
                  className="text-slate-500 hover:text-slate-200 transition-colors ml-4 shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};
