import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '../../lib/cn.js';

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    iconClass: 'text-brand-emerald-600 dark:text-brand-emerald-400',
    barClass: 'bg-brand-emerald-500',
    label: 'Succès',
  },
  error: {
    icon: XCircle,
    iconClass: 'text-brand-danger',
    barClass: 'bg-brand-danger',
    label: 'Erreur',
  },
  warning: {
    icon: AlertTriangle,
    iconClass: 'text-brand-warning-600 dark:text-brand-warning-400',
    barClass: 'bg-brand-warning-500',
    label: 'Attention',
  },
  info: {
    icon: Info,
    iconClass: 'text-navy-500 dark:text-navy-300',
    barClass: 'bg-navy-500',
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
      className="pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-xl border border-line bg-raised p-4 pr-10 shadow-float animate-slide-in-right"
    >
      <span className={cn('absolute inset-y-0 left-0 w-1', style.barClass)} aria-hidden="true" />
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', style.iconClass)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-5 text-ink">{toast.title}</p>
        {toast.message ? (
          <p className="mt-1 text-sm leading-5 text-ink-muted">{toast.message}</p>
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

/**
 * Conteneur des toasts, affiché en bas à droite (pleine largeur sur mobile).
 * @param {{toasts: Array<object>, onDismiss: (id: string|number) => void}} props
 */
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
