/**
 * Toast notifications
 */

import { createContext, useContext, useState, useCallback, useMemo, useRef, ReactNode } from 'react';

interface Toast {
  id: number;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

interface ToastContextType {
  showToast: (type: Toast['type'], message: string) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  warning: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const seq = useRef(0);

  const showToast = useCallback((type: Toast['type'], message: string) => {
    const id = ++seq.current;
    setToasts((prev) => {
      // Mesmo aviso já na tela: não empilha de novo
      if (prev.some((t) => t.message === message)) return prev;
      return [...prev, { id, type, message }].slice(-3);
    });
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const value = useMemo(
    () => ({
      showToast,
      success: (msg: string) => showToast('success', msg),
      error: (msg: string) => showToast('error', msg),
      info: (msg: string) => showToast('info', msg),
      warning: (msg: string) => showToast('warning', msg),
    }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-container" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast toast-${toast.type}`}
            role="alert"
          >
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast deve ser usado dentro de ToastProvider');
  }
  return context;
}