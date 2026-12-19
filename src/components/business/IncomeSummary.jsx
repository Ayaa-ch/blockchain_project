import { Clock, Coins, PiggyBank } from 'lucide-react';
import { Card } from '@/components/ui/Card.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { cn } from '@/lib/cn.js';
import { formatCurrency, formatNumber } from '@/services/index.js';

/** Un bloc de statistique de revenus. */
function SummaryBlock({ icon: Icon, label, iconClassName, children, className }) {
  return (
    <div className={cn('rounded-xl border border-line bg-subtle/50 p-3.5', className)}>
      <span className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
        <Icon className={cn('h-3.5 w-3.5 shrink-0', iconClassName)} aria-hidden="true" />
        {label}
      </span>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

/**
 * Résumé des revenus locatifs : à réclamer, déjà perçus et distributions en attente.
 *
 * @param {{
 *   claimableRaw?: string,
 *   claimedRaw?: string,
 *   pendingCount?: number,
 *   isLoading?: boolean,
 *   className?: string,
 *   action?: React.ReactNode,
 *   note?: React.ReactNode
 * }} props
 */
export function IncomeSummary({
  claimableRaw = '0',
  claimedRaw = '0',
  pendingCount = 0,
  isLoading = false,
  className,
  action = null,
  note = null,
}) {
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="eyebrow text-brand-emerald-700 dark:text-brand-emerald-300">
            Revenus locatifs
          </span>
          <p className="mt-1 text-sm text-ink-muted">
            Loyers distribués au prorata de vos parts détenues.
          </p>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <SummaryBlock
          icon={Coins}
          label="À réclamer"
          iconClassName="text-brand-emerald-600 dark:text-brand-emerald-300"
        >
          {isLoading ? (
            <Skeleton className="h-7 w-24" />
          ) : (
            <p className="font-display text-xl font-semibold tabular-nums text-brand-emerald-700 dark:text-brand-emerald-300">
              {formatCurrency(claimableRaw)}
            </p>
          )}
        </SummaryBlock>

        <SummaryBlock
          icon={PiggyBank}
          label="Déjà perçus"
          iconClassName="text-navy-600 dark:text-navy-200"
        >
          {isLoading ? (
            <Skeleton className="h-7 w-24" />
          ) : (
            <p className="font-display text-xl font-semibold tabular-nums text-ink">
              {formatCurrency(claimedRaw)}
            </p>
          )}
        </SummaryBlock>

        <SummaryBlock
          icon={Clock}
          label="Distributions en attente"
          iconClassName="text-brand-gold-600 dark:text-brand-gold-300"
        >
          {isLoading ? (
            <Skeleton className="h-7 w-16" />
          ) : (
            <p className="flex items-baseline gap-1.5">
              <span className="font-display text-xl font-semibold tabular-nums text-ink">
                {formatNumber(pendingCount)}
              </span>
              <span className="text-xs text-ink-subtle">en attente</span>
            </p>
          )}
        </SummaryBlock>
      </div>

      {note ? <p className="mt-3 text-xs leading-relaxed text-ink-subtle">{note}</p> : null}
    </Card>
  );
}

export default IncomeSummary;
