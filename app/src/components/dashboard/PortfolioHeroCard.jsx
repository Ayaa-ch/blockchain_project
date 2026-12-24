import { Wallet } from 'lucide-react';
import env from '@/config/env.js';
import { formatEthAmount, formatNumber } from '@/services';
import { cn } from '@/lib/cn.js';
import { Card } from '@/components/ui/Card.jsx';
import { Badge } from '@/components/ui/Badge.jsx';
import { Money } from '@/components/ui/Money.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { Sparkline } from '@/components/dashboard/Sparkline.jsx';

/**
 * Carte héros « Patrimoine » du tableau de bord : valeur du portefeuille au prix
 * d'achat (ETH), revenus sur 30 jours, sparkline en fond et indicateurs secondaires.
 */
export function PortfolioHeroCard({
  totalValueRaw = '0',
  investedRaw = '0',
  pendingRaw = '0',
  claimedRaw = '0',
  income30d = 0,
  spark = [],
  holdingsCount = 0,
  isLoading = false,
  className,
}) {
  if (isLoading) {
    return (
      <Card className={cn('relative overflow-hidden p-6', className)}>
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-4 h-12 w-2/3" />
        <Skeleton className="mt-3 h-4 w-40" />
        <div className="mt-8 grid grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-16 rounded-2xl" />
          ))}
        </div>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        'relative overflow-hidden border-line/60 p-6 shadow-card sm:p-7',
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-emerald-50/80 via-transparent to-brand-indigo-50/60 dark:from-brand-emerald-500/[0.07] dark:to-brand-indigo-500/[0.08]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 opacity-70" aria-hidden="true">
        <Sparkline values={spark} stroke="#10B981" height={112} strokeWidth={2.5} />
      </div>

      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink-subtle">
            Valeur au prix d’achat
          </p>
          <Badge variant="emerald" size="sm" icon={Wallet}>
            {holdingsCount} bien{holdingsCount > 1 ? 's' : ''}
          </Badge>
        </div>

        <p className="mt-3 font-display text-[2.5rem] font-bold leading-none tracking-tight text-ink sm:text-[2.75rem]">
          {formatEthAmount(totalValueRaw)}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
          <span className="text-ink-muted">
            {formatNumber(income30d, { maximumFractionDigits: 2 })}
            {'\u202F'}
            {env.paymentTokenSymbol} perçus sur 30 jours
          </span>
        </div>

        <dl className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="rounded-2xl border border-line/60 bg-raised/70 p-3.5 backdrop-blur-sm">
            <dt className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Capital investi
            </dt>
            <dd className="amount mt-1 text-sm font-bold text-ink sm:text-base">
              {formatEthAmount(investedRaw)}
            </dd>
          </div>
          <div className="rounded-2xl border border-line/60 bg-raised/70 p-3.5 backdrop-blur-sm">
            <dt className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Revenus perçus
            </dt>
            <dd className="amount mt-1 text-sm font-bold text-ink sm:text-base">
              <Money raw={claimedRaw} />
            </dd>
          </div>
        </dl>

        <p className="mt-3 text-2xs leading-relaxed text-ink-subtle">
          En attente de réclamation : <Money raw={pendingRaw} className="font-semibold text-ink-muted" />
        </p>
      </div>
    </Card>
  );
}

export default PortfolioHeroCard;
