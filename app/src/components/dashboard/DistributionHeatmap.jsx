import env from '@/config/env.js';
import { formatNumber } from '@/services';
import { cn } from '@/lib/cn.js';
import { Skeleton } from '@/components/ui/Skeleton.jsx';

const LEVEL_CLASSES = [
  'bg-subtle dark:bg-navy-800',
  'bg-brand-emerald-200 dark:bg-brand-emerald-900',
  'bg-brand-emerald-300 dark:bg-brand-emerald-700',
  'bg-brand-emerald-400 dark:bg-brand-emerald-500',
  'bg-brand-emerald-600 dark:bg-brand-emerald-400',
];

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

/**
 * Calendrier de chaleur des distributions (style contributions GitHub) sur 12 mois :
 * une colonne par semaine, une ligne par jour, intensité = montant reçu.
 */
export function DistributionHeatmap({ data, isLoading = false, className }) {
  if (isLoading || !data) return <Skeleton className="h-[190px] w-full rounded-2xl" />;

  const { weeks = [], monthLabels = [], maxAmount = 0, hasData = false } = data;
  const total = weeks.reduce(
    (sum, week) => sum + week.reduce((weekSum, cell) => weekSum + (cell?.amount || 0), 0),
    0,
  );

  return (
    <div className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-ink">
          {formatNumber(total, { maximumFractionDigits: 2 })}
          {'\u202F'}
          {env.paymentTokenSymbol}{' '}
          <span className="font-normal text-ink-muted">reçus sur 12 mois</span>
        </p>
        {!hasData ? <span className="text-xs text-ink-subtle">Aucune distribution réclamée</span> : null}
      </div>

      <div className="mt-3 overflow-x-auto pb-1 no-scrollbar">
        <div className="inline-block min-w-[620px]">
          <div
            className="mb-1 grid text-2xs text-ink-subtle"
            style={{ gridTemplateColumns: `repeat(${Math.max(weeks.length, 1)}, 12px)`, columnGap: '3px' }}
            aria-hidden="true"
          >
            {monthLabels.map((month) => (
              <span
                key={`${month.label}-${month.weekIndex}`}
                style={{ gridColumn: `${month.weekIndex + 1} / span 4` }}
                className="whitespace-nowrap capitalize"
              >
                {month.label}
              </span>
            ))}
          </div>

          <div
            className="grid"
            style={{
              gridTemplateColumns: `repeat(${Math.max(weeks.length, 1)}, 12px)`,
              gridTemplateRows: 'repeat(7, 12px)',
              gridAutoFlow: 'column',
              gap: '3px',
            }}
            role="img"
            aria-label={`Calendrier des distributions sur 12 mois, ${formatNumber(total, { maximumFractionDigits: 2 })} ${env.paymentTokenSymbol} reçus`}
          >
            {weeks.map((week, weekIndex) =>
              week.map((cell, dayIndex) =>
                cell ? (
                  <div
                    key={cell.key}
                    title={`${cell.label} : ${formatNumber(cell.amount, { maximumFractionDigits: 2 })} ${env.paymentTokenSymbol}`}
                    className={cn(
                      'h-3 w-3 rounded-[3px] transition-transform duration-150 hover:scale-125',
                      LEVEL_CLASSES[cell.level] || LEVEL_CLASSES[0],
                    )}
                  />
                ) : (
                  <div key={`empty-${weekIndex}-${dayIndex}`} className="h-3 w-3" aria-hidden="true" />
                ),
              ),
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-2xs text-ink-subtle">
            <div className="flex items-center gap-2" aria-hidden="true">
              {WEEKDAYS.map((day, index) => (
                <span key={day} className={cn(index % 2 === 1 && 'opacity-0')}>
                  {day}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span>Moins</span>
              {LEVEL_CLASSES.map((levelClass, index) => (
                <span key={index} className={cn('h-2.5 w-2.5 rounded-[3px]', levelClass)} />
              ))}
              <span>Plus</span>
              {maxAmount > 0 ? (
                <span className="ml-1">
                  (max {formatNumber(maxAmount, { maximumFractionDigits: 0 })}
                  {'\u202F'}
                  {env.paymentTokenSymbol})
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DistributionHeatmap;
