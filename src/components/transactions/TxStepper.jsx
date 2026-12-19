import { Check, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/cn.js';

/**
 * Étapes d'une transaction (vertical) : terminée, active, en erreur ou en attente.
 * @param {{steps: Array<{label: string, description?: string}>, current?: number, error?: boolean, className?: string}} props
 */
export function TxStepper({ steps = [], current = 0, error = false, className }) {
  return (
    <ol className={cn('flex flex-col', className)} aria-label="Étapes de la transaction">
      {steps.map((step, index) => {
        const isDone = index < current;
        const isActive = index === current;
        const isError = isActive && error;
        const isPending = index > current;
        const isLast = index === steps.length - 1;

        return (
          <li
            key={`${step.label}-${index}`}
            aria-current={isActive ? 'step' : undefined}
            className={cn('relative flex gap-3 pb-5 last:pb-0', isLast && 'pb-0')}
          >
            {!isLast ? (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 rounded-full',
                  isDone ? 'bg-brand-emerald-500' : 'bg-line',
                )}
              />
            ) : null}
            <span
              aria-hidden="true"
              className={cn(
                'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold',
                isDone &&
                  'border-brand-emerald-500 bg-brand-emerald-500 text-white dark:border-brand-emerald-400 dark:bg-brand-emerald-400 dark:text-navy-950',
                isActive &&
                  !isError &&
                  'border-navy-900 bg-navy-900 text-white dark:border-brand-emerald-400 dark:bg-brand-emerald-400 dark:text-navy-950',
                isError &&
                  'border-brand-danger-600 bg-brand-danger-600 text-white dark:border-brand-danger-500 dark:bg-brand-danger-500',
                isPending && 'border-line bg-subtle text-ink-subtle',
              )}
            >
              {isDone ? (
                <Check className="h-4 w-4" />
              ) : isError ? (
                <X className="h-4 w-4" />
              ) : isActive ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                index + 1
              )}
            </span>
            <div className="min-w-0 pt-0.5">
              <p
                className={cn(
                  'text-sm font-semibold leading-6',
                  isDone && 'text-brand-emerald-700 dark:text-brand-emerald-300',
                  isActive && !isError && 'text-ink',
                  isError && 'text-brand-danger-700 dark:text-brand-danger-300',
                  isPending && 'text-ink-subtle',
                )}
              >
                {step.label}
              </p>
              {step.description ? (
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{step.description}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default TxStepper;
