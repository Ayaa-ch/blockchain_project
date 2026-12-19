import { cn } from '../../lib/cn.js';

/**
 * État vide illustré : illustration, titre, description, action(s).
 */
export function EmptyState({
  illustration,
  title,
  description,
  action,
  secondaryAction,
  compact = false,
  className,
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-raised/60 px-6 text-center',
        compact ? 'py-8' : 'py-12 sm:py-16',
        className,
      )}
    >
      {illustration ? (
        <div
          className={cn(
            'mb-5 w-full select-none',
            compact ? 'max-w-[180px]' : 'max-w-[280px]',
          )}
          aria-hidden="true"
        >
          {illustration}
        </div>
      ) : null}
      <h3
        className={cn(
          'font-display font-semibold text-ink',
          compact ? 'text-lg' : 'text-xl sm:text-2xl',
        )}
      >
        {title}
      </h3>
      {description ? (
        <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">{description}</p>
      ) : null}
      {action || secondaryAction ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}

export default EmptyState;
