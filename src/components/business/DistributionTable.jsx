import { useMemo } from 'react';
import { Check, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/Badge.jsx';
import { DataTable } from '@/components/ui/DataTable.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { EmptyIncomeIllustration } from '@/components/illustrations/Illustrations.jsx';
import { cn } from '@/lib/cn.js';
import { formatCurrency, formatDate } from '@/services/index.js';

/** Conversion tolérante d'un montant brut en BigInt. */
function toBigInt(value) {
  try {
    return BigInt(value ?? '0');
  } catch {
    return 0n;
  }
}

/**
 * Historique simple des distributions de revenus d'un bien :
 * Date · Montant total · Ma part · Statut (À réclamer / Réclamé).
 *
 * @param {{
 *   distributions?: import('@/services/index.js').Distribution[],
 *   isLoading?: boolean,
 *   className?: string
 * }} props
 */
export function DistributionTable({ distributions = [], isLoading = false, className }) {
  const sorted = useMemo(() => {
    const list = Array.isArray(distributions) ? [...distributions] : [];
    return list.sort((a, b) => new Date(b?.timestamp || 0) - new Date(a?.timestamp || 0));
  }, [distributions]);

  const columns = useMemo(
    () => [
      {
        key: 'timestamp',
        header: 'Date',
        render: (row) => (
          <span className="whitespace-nowrap font-medium text-ink">
            {formatDate(row.timestamp)}
          </span>
        ),
      },
      {
        key: 'totalAmount',
        header: 'Montant total',
        align: 'right',
        render: (row) => (
          <span className="whitespace-nowrap font-semibold tabular-nums text-ink">
            {formatCurrency(row.totalAmount)}
          </span>
        ),
      },
      {
        key: 'myShare',
        header: 'Ma part',
        align: 'right',
        render: (row) => {
          const amount = toBigInt(row.hasClaimed ? row.myClaimed : row.myPending);
          return amount > 0n ? (
            <span className="whitespace-nowrap font-semibold tabular-nums text-ink">
              {formatCurrency(amount.toString())}
            </span>
          ) : (
            <span className="text-ink-subtle">—</span>
          );
        },
      },
      {
        key: 'status',
        header: 'Statut',
        align: 'right',
        render: (row) =>
          row.hasClaimed ? (
            <Badge variant="emerald" size="sm" icon={Check}>
              Réclamé
            </Badge>
          ) : toBigInt(row.myPending) > 0n ? (
            <Badge variant="gold" size="sm" icon={Clock}>
              À réclamer
            </Badge>
          ) : (
            <span className="text-ink-subtle">—</span>
          ),
      },
    ],
    [],
  );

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
      minWidth="min-w-[640px]"
    />
  );
}

export default DistributionTable;
