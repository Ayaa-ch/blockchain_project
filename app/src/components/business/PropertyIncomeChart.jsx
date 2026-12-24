import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import env from '@/config/env.js';
import { formatDate, formatNumber, formatShortDate, rawToNumber } from '@/services';
import { Skeleton } from '@/components/ui/Skeleton.jsx';

const tokenText = (value) =>
  `${formatNumber(value, { maximumFractionDigits: 2 })}\u202F${env.paymentTokenSymbol}`;

function IncomeTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="min-w-[190px] rounded-2xl border border-line bg-raised/95 p-3 text-xs shadow-card backdrop-blur-sm">
      <p className="font-semibold text-ink">{row.full}</p>
      <p className="mt-1 flex justify-between gap-3 text-ink-muted">
        <span>Distribution totale</span>
        <span className="amount font-semibold text-ink">{tokenText(row.total)}</span>
      </p>
      <p className="mt-0.5 flex justify-between gap-3 text-ink-muted">
        <span>Ma part réclamée</span>
        <span className="amount font-semibold text-brand-emerald-700 dark:text-brand-emerald-300">{tokenText(row.claimed)}</span>
      </p>
      <p className="mt-0.5 flex justify-between gap-3 text-ink-muted">
        <span>Ma part en attente</span>
        <span className="amount font-semibold text-brand-warning-700 dark:text-brand-warning-300">{tokenText(row.pending)}</span>
      </p>
    </div>
  );
}

/**
 * Historique des distributions d'un bien en barres empilées :
 * ma part réclamée, ma part en attente, autres détenteurs.
 */
export function PropertyIncomeChart({ history = [], isLoading = false, className }) {
  if (isLoading) return <Skeleton className="h-[240px] w-full rounded-2xl" />;

  const data = [...history]
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
    .map((distribution) => {
      const total = rawToNumber(distribution.totalAmount, env.paymentTokenDecimals);
      const claimed = distribution.hasClaimed
        ? rawToNumber(distribution.myClaimed, env.paymentTokenDecimals)
        : 0;
      const pending = rawToNumber(distribution.myPending, env.paymentTokenDecimals);
      return {
        label: formatShortDate(distribution.timestamp),
        full: formatDate(distribution.timestamp),
        total: Math.round(total * 100) / 100,
        claimed: Math.round(claimed * 100) / 100,
        pending: Math.round(pending * 100) / 100,
        others: Math.max(0, Math.round((total - claimed - pending) * 100) / 100),
      };
    });

  if (data.length === 0) {
    return (
      <p className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-line/70 bg-subtle/30 px-6 text-center text-sm text-ink-muted">
        Aucune distribution pour ce bien pour l'instant.
      </p>
    );
  }

  return (
    <div className={className}>
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -10 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} strokeDasharray="4 6" stroke="rgb(var(--line))" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'rgb(var(--ink-subtle))', fontSize: 11 }}
              interval="preserveStartEnd"
            />
            <YAxis
              width={50}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'rgb(var(--ink-subtle))', fontSize: 11 }}
              tickFormatter={(value) => formatNumber(value, { maximumFractionDigits: 0 })}
            />
            <Tooltip cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }} content={<IncomeTooltip />} />
            <Bar dataKey="claimed" stackId="income" name="Ma part réclamée" fill="#10B981" maxBarSize={30} />
            <Bar dataKey="pending" stackId="income" name="Ma part en attente" fill="#F59E0B" maxBarSize={30} />
            <Bar dataKey="others" stackId="income" name="Autres détenteurs" fill="#6366F1" fillOpacity={0.45} radius={[4, 4, 0, 0]} maxBarSize={30} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-2xs text-ink-muted">
        {[
          { label: 'Ma part réclamée', color: '#10B981' },
          { label: 'Ma part en attente', color: '#F59E0B' },
          { label: 'Autres détenteurs', color: '#6366F1' },
        ].map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} aria-hidden="true" />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default PropertyIncomeChart;
