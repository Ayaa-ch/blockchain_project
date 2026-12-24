import env from '@/config/env.js';
import { formatNumber } from '@/services';
import { Skeleton } from '@/components/ui/Skeleton.jsx';

/**
 * Frise chronologique des 6 prochains mois de revenus projetés.
 * Les montants sont des estimations (rendement indicatif actuel × parts détenues).
 */
export function UpcomingIncomeTimeline({ data = [], isLoading = false, className }) {
  if (isLoading) return <Skeleton className="h-[150px] w-full rounded-2xl" />;
  if (data.length === 0) {
    return (
      <p className="flex h-[150px] items-center justify-center rounded-2xl border border-dashed border-line/70 bg-subtle/30 px-6 text-center text-sm text-ink-muted">
        Aucune projection disponible.
      </p>
    );
  }

  return (
    <div className={className}>
      <ol className="relative flex gap-3 overflow-x-auto pb-2 no-scrollbar" aria-label="Revenus estimés des 6 prochains mois">
        <span className="pointer-events-none absolute left-2 right-2 top-[13px] border-t border-dashed border-line" aria-hidden="true" />
        {data.map((month, index) => (
          <li key={month.key} className="relative min-w-[92px] flex-1 pt-0">
            <span
              className="relative z-10 flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 border-raised shadow-xs"
              style={{ backgroundColor: index === 0 ? '#10B981' : '#6366F1' }}
              aria-hidden="true"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
            </span>
            <p className="mt-2 text-xs font-semibold capitalize text-ink">{month.fullLabel}</p>
            <p className="amount mt-0.5 whitespace-nowrap text-sm font-bold text-brand-emerald-700 dark:text-brand-emerald-300">
              {formatNumber(month.amount, { maximumFractionDigits: 2 })}
              {'\u202F'}
              <span className="text-2xs font-semibold text-ink-subtle">{env.paymentTokenSymbol}</span>
            </p>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-2xs leading-relaxed text-ink-subtle">
        Estimation basée sur les parts détenues et les rendements indicatifs actuels. Les montants
        réels dépendront des loyers effectivement distribués.
      </p>
    </div>
  );
}

export default UpcomingIncomeTimeline;
