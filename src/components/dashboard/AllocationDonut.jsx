import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { cn } from '@/lib/cn.js';
import { env } from '@/config/env.js';
import { formatCurrency, formatNumber, formatPercent } from '@/services/index.js';

const PALETTE = [
  '#10B981',
  '#0F2A4A',
  '#C9A227',
  '#3F6B9A',
  '#34D399',
  '#D4AE3D',
  '#638BB5',
  '#047857',
];

/** Convertit une valeur de graphique en nombre exploitable. */
function toNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
}

/**
 * Donut d'allocation du portefeuille avec total au centre et légende détaillée.
 *
 * @param {{
 *   data?: Array<{name: string, value: number, color?: string}>,
 *   totalRaw?: string,
 *   isLoading?: boolean,
 *   className?: string
 * }} props
 */
export function AllocationDonut({ data = [], totalRaw = '0', isLoading = false, className }) {
  const safeData = (Array.isArray(data) ? data : [])
    .map((item, index) => ({
      name: item?.name || `Bien ${index + 1}`,
      value: toNumber(item?.value),
      color: item?.color || PALETTE[index % PALETTE.length],
    }))
    .filter((item) => item.value > 0);

  const sum = safeData.reduce((total, item) => total + item.value, 0);
  const hasRawTotal = /^\d+$/.test(String(totalRaw ?? '')) && BigInt(String(totalRaw)) > 0n;
  const totalLabel = hasRawTotal
    ? formatCurrency(totalRaw)
    : `${formatNumber(sum, { maximumFractionDigits: 2 })}\u202F${env.paymentTokenSymbol}`;

  if (isLoading) {
    return (
      <div className={cn('flex flex-col gap-4', className)} aria-hidden="true">
        <div className="flex h-[220px] items-center justify-center">
          <Skeleton className="h-[176px] w-[176px] rounded-full" />
        </div>
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center gap-2">
              <Skeleton className="h-2.5 w-2.5 rounded-full" />
              <Skeleton className="h-3 flex-1" />
              <Skeleton className="h-3 w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (safeData.length === 0) {
    return (
      <div
        className={cn(
          'flex h-[220px] items-center justify-center rounded-xl border border-dashed border-line bg-raised/60 px-4 text-center text-sm text-ink-subtle',
          className,
        )}
      >
        Aucune allocation
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <div className="relative h-[220px] w-full">
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={safeData}
              dataKey="value"
              nameKey="name"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={2}
              cornerRadius={4}
              stroke="none"
              isAnimationActive={false}
            >
              {safeData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-10 text-center">
          <span className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
            Valeur totale
          </span>
          <span className="mt-1 font-display text-xl font-semibold tabular-nums leading-tight text-ink">
            {totalLabel}
          </span>
        </div>
      </div>

      <ul className="space-y-2">
        {safeData.map((entry) => {
          const share = sum > 0 ? (entry.value / sum) * 100 : 0;
          return (
            <li key={entry.name} className="flex items-center gap-2 text-sm">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate text-ink-muted">{entry.name}</span>
              <span className="shrink-0 text-xs font-medium tabular-nums text-ink-subtle">
                {formatPercent(share, 1)}
              </span>
              <span className="w-24 shrink-0 text-right text-sm font-semibold tabular-nums text-ink">
                {formatNumber(entry.value, { maximumFractionDigits: 2 })}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default AllocationDonut;
