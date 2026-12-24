import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '../../lib/cn.js';

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    chip: 'bg-brand-emerald-50 text-brand-emerald-600 dark:bg-brand-emerald-500/15 dark:text-brand-emerald-300',
    bar: 'bg-brand-emerald-500',
    label: 'Succès',
  },
  error: {
    icon: XCircle,
    chip: 'bg-brand-danger-50 text-brand-danger-600 dark:bg-brand-danger-500/15 dark:text-brand-danger-300',
    bar: 'bg-brand-danger-500',
    label: 'Erreur',
  },
  warning: {
    icon: AlertTriangle,
    chip: 'bg-brand-warning-50 text-brand-warning-600 dark:bg-brand-warning-500/15 dark:text-brand-warning-300',
    bar: 'bg-brand-warning-500',
    label: 'Attention',
  },
  info: {
    icon: Info,
    chip: 'bg-brand-indigo-50 text-brand-indigo-600 dark:bg-brand-indigo-500/15 dark:text-brand-indigo-300',
    bar: 'bg-brand-indigo-500',
    label: 'Information',
  },
};

/**
 * Toast unitaire (présentationnel).
 * @param {{toast: {id: string|number, type?: 'success'|'error'|'info'|'warning', title: string, message?: string}, onDismiss: (id: string|number) => void}} props
 */
export function Toast({ toast, onDismiss }) {
  const type = toast.type && TOAST_STYLES[toast.type] ? toast.type : 'info';
  const style = TOAST_STYLES[type];
  const Icon = style.icon;

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className="pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-2xl border border-line/70 bg-raised p-4 pr-10 shadow-float animate-slide-in-right"
    >
      <span className={cn('absolute inset-y-0 left-0 w-1', style.bar)} aria-hidden="true" />
      <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', style.chip)} aria-hidden="true">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-5 text-ink">{toast.title}</p>
        {toast.message ? (
          <p className="mt-0.5 text-sm leading-5 text-ink-muted">{toast.message}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="absolute right-2 top-2 rounded-lg p-1.5 text-ink-subtle transition-colors duration-150 hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
        aria-label="Fermer la notification"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
      <span className="sr-only">{style.label}</span>
    </div>
  );
}

/** Conteneur des toasts, en bas à droite (pleine largeur sur mobile). */
export function ToastViewport({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      aria-relevant="additions"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[110] flex flex-col items-end gap-3 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[380px]"
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

export default Toast;
