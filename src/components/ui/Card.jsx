import { forwardRef } from 'react';
import { cn } from '../../lib/cn.js';

/**
 * Carte de surface (rayon 16 px, bordure fine, ombre douce à 3 niveaux via `elevation`).
 */
export const Card = forwardRef(function Card(
  { as: Component = 'div', className, hover = false, padded = false, elevation = 'soft', children, ...rest },
  ref,
) {
  const shadows = {
    none: '',
    soft: 'shadow-soft',
    card: 'shadow-card',
    float: 'shadow-float',
  };
  return (
    <Component
      ref={ref}
      className={cn(
        'rounded-2xl border border-line bg-raised',
        shadows[elevation] ?? shadows.soft,
        padded && 'p-5 sm:p-6',
        hover &&
          'transition-all duration-200 ease-smooth hover:-translate-y-0.5 hover:border-navy-200 hover:shadow-card dark:hover:border-navy-600',
        className,
      )}
      {...rest}
    >
      {children}
    </Component>
  );
});

/** En-tête de carte standardisé : titre, description, action à droite. */
export function CardHeader({ title, description, action, icon: Icon, className, titleClassName }) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {Icon ? (
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700 dark:bg-navy-400/10 dark:text-navy-200">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className={cn('font-display text-xl font-semibold leading-tight text-ink', titleClassName)}>
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">{description}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export default Card;
