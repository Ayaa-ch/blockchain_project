import { useMemo } from 'react';
import { Check, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/Badge.jsx';
import { DataTable } from '@/components/ui/DataTable.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { EmptyIncomeIllustration } from '@/components/illustrations/Illustrations.jsx';
import { cn } from '@/lib/cn.js';
import { formatCurrency, formatDate, formatNumber } from '@/services/index.js';

/** Conversion tolérante d'un montant brut en BigInt. */
function toBigInt(value) {
  try {
    return BigInt(value ?? '0');
  } catch {
    return 0n;
  }
}

/** Pastille de statut de la part de l'investisseur connecté. */
function MyShare({ distribution }) {
  const myClaimed = toBigInt(distribution.myClaimed);
  const myPending = toBigInt(distribution.myPending);

  if (distribution.hasClaimed && myClaimed > 0n) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <span className="font-semibold tabular-nums text-ink">
          {formatCurrency(distribution.myClaimed)}
        </span>
        <Badge variant="emerald" size="sm" icon={Check}>
          Réclamé
        </Badge>
      </div>
    );
  }

  if (myPending > 0n) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <span className="font-semibold tabular-nums text-brand-gold-700 dark:text-brand-gold-300">
          {formatCurrency(distribution.myPending)}
        </span>
        <Badge variant="gold" size="sm" icon={Clock}>
          À réclamer
        </Badge>
      </div>
    );
  }

  return <span className="text-ink-subtle">—</span>;
}

/**
 * Historique des distributions de revenus d'un bien.
 *
 * @param {{
 *   distributions?: import('@/services/index.js').Distribution[],
 *   isLoading?: boolean,
 *   isConnected?: boolean,
 *   className?: string
 * }} props
 */
export function DistributionTable({
  distributions = [],
  isLoading = false,
  isConnected = true,
  className,
}) {
  const sorted = useMemo(() => {
    const list = Array.isArray(distributions) ? [...distributions] : [];
    return list.sort((a, b) => new Date(b?.timestamp || 0) - new Date(a?.timestamp || 0));
  }, [distributions]);

  const columns = useMemo(() => {
    const base = [
      {
        key: 'timestamp',
        header: 'Date',
        render: (row) => (
          <div>
            <span className="font-medium text-ink">{formatDate(row.timestamp)}</span>
            <span className="mt-0.5 block text-xs tabular-nums text-ink-subtle">
              #{row.distributionId}
            </span>
          </div>
        ),
      },
      {
        key: 'totalAmount',
        header: 'Montant total',
        align: 'right',
        render: (row) => (
          <span className="font-semibold tabular-nums text-ink">
            {formatCurrency(row.totalAmount)}
          </span>
        ),
      },
      {
        key: 'totalEligible',
        header: 'Parts éligibles',
        align: 'right',
        render: (row) => (
          <span className="tabular-nums text-ink-muted">
            {formatNumber(row.totalEligible)}{' '}
            <span className="text-xs text-ink-subtle">parts</span>
          </span>
        ),
      },
    ];

    if (isConnected) {
      base.push({
        key: 'myShare',
        header: 'Ma part',
        align: 'right',
        render: (row) => <MyShare distribution={row} />,
      });
    }

    base.push({
      key: 'status',
      header: 'Statut global',
      align: 'right',
      render: (row) => {
        const isSettled = toBigInt(row.totalClaimed) >= toBigInt(row.totalAmount);
        return (
          <Badge variant={isSettled ? 'emerald' : 'navy'} size="sm" dot>
            {isSettled ? 'Soldée' : 'En cours'}
          </Badge>
        );
      },
    });

    return base;
  }, [isConnected]);

  if (!isLoading && sorted.length === 0) {
    return (
      <EmptyState
        compact
        className={className}
        illustration={<EmptyIncomeIllustration className="mx-auto w-full max-w-[200px]" />}
        title="Aucun revenu distribué pour l'instant"
        description="Les loyers déposés par l'administrateur apparaîtront ici dès la première distribution."
      />
    );
  }

  return (
    <DataTable
      className={cn(className)}
      columns={columns}
      rows={sorted}
      rowKey={(row) => String(row.distributionId)}
      isLoading={isLoading}
      caption="Historique des distributions de revenus"
      empty="Aucun revenu distribué pour l'instant."
      minWidth={isConnected ? 'min-w-[760px]' : 'min-w-[620px]'}
    />
  );
}

export default DistributionTable;
