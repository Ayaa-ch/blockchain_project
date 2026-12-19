import { useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { getErrorMessage } from '../../services/index.js';
import { Button } from './Button.jsx';

/**
 * État d'erreur avec bouton « Réessayer ».
 * `error` peut être une Web3Error, une Error ou une chaîne ; `message` permet de surcharger le texte.
 */
export function ErrorState({
  title = 'Une erreur est survenue',
  message,
  error,
  onRetry,
  retryLabel = 'Réessayer',
  compact = false,
  className,
  children,
}) {
  const [retrying, setRetrying] = useState(false);
  const description = message || (error ? getErrorMessage(error) : null);

  const handleRetry = async () => {
    if (!onRetry) return;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-brand-danger-200 bg-brand-danger-50/60 px-6 text-center dark:border-brand-danger-500/25 dark:bg-brand-danger-500/5',
        compact ? 'py-6' : 'py-10 sm:py-12',
        className,
      )}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-danger-100 text-brand-danger-600 dark:bg-brand-danger-500/15 dark:text-brand-danger-300">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className={cn('mt-4 font-display font-semibold text-ink', compact ? 'text-lg' : 'text-xl')}>
        {title}
      </h3>
      {description ? (
        <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">{description}</p>
      ) : null}
      {children ? <div className="mt-4">{children}</div> : null}
      {onRetry ? (
        <Button
          variant="secondary"
          size="sm"
          className="mt-5"
          onClick={handleRetry}
          loading={retrying}
          loadingText="Nouvelle tentative…"
          leftIcon={RefreshCw}
        >
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}

export default ErrorState;
