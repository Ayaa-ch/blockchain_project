import { ArrowDownLeft, Clock } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { EmptyIncomeIllustration } from '@/components/illustrations/Illustrations.jsx';
import { cn } from '@/lib/cn.js';
import { formatCurrency, formatDate } from '@/services/index.js';

/**
 * Liste des dernières activités de revenus (loyers perçus ou à réclamer).
 *
 * @param {{
 *   items?: Array<{
 *     id: string,
 *     type?: string,
 *     propertyId?: string,
 *     title: string,
 *     label?: string,
 *     amountRaw: string,
 *     timestamp: string,
 *     txHash?: string|null,
 *     direction?: 'in'|'pending'
 *   }>,
 *   isLoading?: boolean,
 *   className?: string
 * }} props
 */
export function ActivityList({ items = [], isLoading = false, className }) {
  const safeItems = Array.isArray(items) ? items : [];

  if (isLoading) {
    return (
      <ul className={cn('divide-y divide-line', className)} aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <li key={index} className="flex items-center gap-3 py-3">
            <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-40 max-w-full" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="h-4 w-20 shrink-0" />
          </li>
        ))}
      </ul>
    );
  }

  if (safeItems.length === 0) {
    return (
      <EmptyState
        compact
        className={className}
        illustration={<EmptyIncomeIllustration className="mx-auto w-full max-w-[200px]" />}
        title="Aucune activité récente"
        description="Vos loyers perçus et distributions en attente apparaîtront ici."
      />
    );
  }

  return (
    <ul className={cn('divide-y divide-line', className)}>
      {safeItems.map((item) => {
        const pending = item.direction === 'pending';
        const Icon = pending ? Clock : ArrowDownLeft;
        const toneClass = pending
          ? 'text-brand-gold-700 dark:text-brand-gold-300'
          : 'text-brand-emerald-700 dark:text-brand-emerald-300';
        const badgeClass = pending
          ? 'bg-brand-gold-50 dark:bg-brand-gold-500/10'
          : 'bg-brand-emerald-50 dark:bg-brand-emerald-500/10';

        return (
          <li key={item.id} className="flex items-center gap-3 py-3">
            <span
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                badgeClass,
              )}
            >
              <Icon className={cn('h-4 w-4', toneClass)} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{item.title}</p>
              <p className="mt-0.5 truncate text-xs text-ink-subtle">
                {item.label ? `${item.label} · ` : ''}
                {formatDate(item.timestamp)}
              </p>
            </div>
            <span className={cn('shrink-0 text-sm font-semibold tabular-nums', toneClass)}>
              {pending ? null : '+'}
              {formatCurrency(item.amountRaw)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default ActivityList;
