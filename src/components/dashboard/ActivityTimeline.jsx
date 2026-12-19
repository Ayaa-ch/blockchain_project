import { ArrowDownLeft, Clock, ShoppingBag } from 'lucide-react';
import { formatDate } from '@/services';
import { cn } from '@/lib/cn.js';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { Money } from '@/components/ui/Money.jsx';
import { EmptyIncomeIllustration } from '@/components/illustrations/Illustrations.jsx';

const TYPE_STYLES = {
  claim: {
    icon: ArrowDownLeft,
    chip: 'bg-brand-emerald-50 text-brand-emerald-700 dark:bg-brand-emerald-500/15 dark:text-brand-emerald-300',
  },
  pending: {
    icon: Clock,
    chip: 'bg-brand-warning-50 text-brand-warning-700 dark:bg-brand-warning-500/15 dark:text-brand-warning-300',
  },
  purchase: {
    icon: ShoppingBag,
    chip: 'bg-brand-indigo-50 text-brand-indigo-700 dark:bg-brand-indigo-500/15 dark:text-brand-indigo-300',
  },
};

/**
 * Timeline verticale de l'activité récente (distribution, réclamation, achat).
 */
export function ActivityTimeline({ items = [], isLoading = false, className }) {
  if (isLoading) {
    return (
      <div className={cn('space-y-4', className)} aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-start gap-3">
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        compact
        className={className}
        illustration={<EmptyIncomeIllustration />}
        title="Aucune activité récente"
        description="Vos distributions et réclamations apparaîtront ici."
      />
    );
  }

  return (
    <ol
      className={cn(
        'relative space-y-4 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-line',
        className,
      )}
    >
      {items.map((item) => {
        const style =
          TYPE_STYLES[item.type] ||
          (item.direction === 'pending' ? TYPE_STYLES.pending : TYPE_STYLES.claim);
        const Icon = style.icon;
        const isIncoming = item.direction === 'in';
        return (
          <li key={item.id} className="relative flex items-start gap-3">
            <span
              className={cn(
                'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-raised',
                style.chip,
              )}
              aria-hidden="true"
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="truncate text-sm font-semibold text-ink">{item.title}</p>
              <p className="mt-0.5 text-xs text-ink-muted">{item.label}</p>
              <time dateTime={item.timestamp} className="mt-0.5 block text-2xs text-ink-subtle">
                {formatDate(item.timestamp, { withTime: true })}
              </time>
            </div>
            <div className="shrink-0 pt-0.5 text-right">
              {isIncoming ? (
                <span className="text-sm font-bold text-brand-emerald-700 dark:text-brand-emerald-300">
                  +<Money raw={item.amountRaw} className="text-sm font-bold" />
                </span>
              ) : (
                <span className="text-sm font-semibold text-brand-warning-700 dark:text-brand-warning-300">
                  <Money raw={item.amountRaw} className="text-sm font-semibold" />
                  <span className="mt-0.5 block text-2xs font-medium uppercase tracking-wide">
                    en attente
                  </span>
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default ActivityTimeline;
