import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ToastViewport } from '../components/ui/Toast.jsx';

const ToastContext = createContext(null);
const MAX_VISIBLE = 4;

/**
 * Fournit `useToast()` : { success, error, info, warning, dismiss }.
 * Les toasts disparaissent automatiquement (5 s, 7 s pour les erreurs).
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const counterRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const push = useCallback(
    (type, title, message, options = {}) => {
      counterRef.current += 1;
      const id = `toast-${counterRef.current}`;
      const duration = options.duration ?? (type === 'error' ? 7000 : 5000);
      setToasts((current) => [...current, { id, type, title, message }].slice(-MAX_VISIBLE));
      if (duration > 0) {
        const timer = setTimeout(() => dismiss(id), duration);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismiss],
  );

  // Nettoyage des timers au démontage
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const toast = useMemo(
    () => ({
      success: (title, message, options) => push('success', title, message, options),
      error: (title, message, options) => push('error', title, message, options),
      info: (title, message, options) => push('info', title, message, options),
      warning: (title, message, options) => push('warning', title, message, options),
      dismiss,
    }),
    [push, dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast doit être utilisé à l’intérieur de <ToastProvider>.');
  return context;
}

export default ToastContext;
