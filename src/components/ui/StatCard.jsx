import { TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { Card } from './Card.jsx';
import { Skeleton } from './Skeleton.jsx';

const ACCENTS = {
  emerald: 'bg-brand-emerald-50 text-brand-emerald-700 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-300',
  navy: 'bg-navy-50 text-navy-700 dark:bg-navy-400/10 dark:text-navy-200',
  gold: 'bg-brand-gold-50 text-brand-gold-700 dark:bg-brand-gold-500/10 dark:text-brand-gold-300',
  amber: 'bg-brand-warning-50 text-brand-warning-700 dark:bg-brand-warning-500/10 dark:text-brand-warning-300',
};

const TREND_TONES = {
  positive: 'bg-brand-emerald-50 text-brand-emerald-800 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-300',
  negative: 'bg-brand-danger-50 text-brand-danger-700 dark:bg-brand-danger-500/10 dark:text-brand-danger-300',
  warning: 'bg-brand-warning-50 text-brand-warning-800 dark:bg-brand-warning-500/10 dark:text-brand-warning-300',
  neutral: 'bg-subtle text-ink-muted',
};

/**
 * Carte de synthèse : libellé, valeur mise en avant, icône et variation / indication.
 */
export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  trend,
  accent = 'navy',
  loading = false,
  className,
  valueClassName,
}) {
  if (loading) {
    return (
      <Card className={cn('p-5', className)}>
        <div className="flex items-start justify-between gap-4" aria-hidden="true">
          <div className="flex-1 space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-11 w-11 rounded-xl" />
        </div>
      </Card>
    );
  }

  const trendTone = trend?.tone || (trend?.positive === false ? 'negative' : trend?.positive ? 'positive' : 'neutral');
  const TrendIcon = trendTone === 'negative' ? TrendingDown : TrendingUp;

  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
            {label}
          </p>
          <p
            className={cn(
              'mt-2 font-display text-[1.75rem] font-semibold leading-tight tracking-tight text-ink sm:text-3xl',
              valueClassName,
            )}
          >
            {value}
          </p>
          {hint ? <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{hint}</p> : null}
        </div>
        {Icon ? (
          <span
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
              ACCENTS[accent] || ACCENTS.navy,
            )}
            aria-hidden="true"
          >
            <Icon className="h-5 w-5" />
          </span>
        ) : null}
      </div>
      {trend && trend.label ? (
        <div className="mt-4 flex items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-semibold',
              TREND_TONES[trendTone] || TREND_TONES.neutral,
            )}
          >
            {trendTone === 'positive' || trendTone === 'negative' ? (
              <TrendIcon className="h-3 w-3" aria-hidden="true" />
            ) : null}
            {trend.label}
          </span>
          {trend.caption ? <span className="text-2xs text-ink-subtle">{trend.caption}</span> : null}
        </div>
      ) : null}
    </Card>
  );
}

export default StatCard;
