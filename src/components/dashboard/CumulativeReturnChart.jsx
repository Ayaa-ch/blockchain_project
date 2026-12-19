import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatNumber, formatPercent } from '@/services';
import env from '@/config/env.js';
import { Skeleton } from '@/components/ui/Skeleton.jsx';

const tokenText = (value) =>
  `${formatNumber(value, { maximumFractionDigits: 2 })}\u202F${env.paymentTokenSymbol}`;

function ReturnTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="min-w-[180px] rounded-2xl border border-line bg-raised/95 p-3 text-xs shadow-card backdrop-blur-sm">
      <p className="font-semibold capitalize text-ink">{row.fullLabel}</p>
      <p className="mt-1.5 flex items-center justify-between gap-3 text-ink-muted">
        <span>Cumul perçu</span>
        <span className="amount font-semibold text-brand-emerald-700 dark:text-brand-emerald-300">{tokenText(row.cumulative)}</span>
      </p>
      <p className="mt-1 flex items-center justify-between gap-3 text-ink-muted">
        <span>Capital investi</span>
        <span className="amount font-semibold text-ink">{tokenText(row.invested)}</span>
      </p>
      <p className="mt-1 flex items-center justify-between gap-3 text-ink-muted">
        <span>Retour</span>
        <span className="amount font-semibold text-ink">{formatPercent(row.roiPercent, 2)}</span>
      </p>
    </div>
  );
}

/**
 * Revenus cumulés vs capital investi, avec point d'équilibre s'il est atteint.
 */
export function CumulativeReturnChart({ points = [], invested = 0, breakEven = null, roiPercent = 0, isLoading = false, className }) {
  if (isLoading) return <Skeleton className="h-[240px] w-full rounded-2xl" />;
  if (points.length === 0) {
    return (
      <p className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-line/70 bg-subtle/30 px-6 text-center text-sm text-ink-muted">
        Pas encore de revenus à comparer.
      </p>
    );
  }

  const domainMax = Math.max(invested, ...points.map((point) => point.cumulative), 1) * 1.12;

  return (
    <div className={className}>
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points} margin={{ top: 10, right: 10, bottom: 0, left: -10 }}>
            <defs>
              <linearGradient id="cumulative-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={0.32} />
                <stop offset="100%" stopColor="#10B981" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="4 6" stroke="rgb(var(--line))" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'rgb(var(--ink-subtle))', fontSize: 11 }}
              interval="preserveStartEnd"
            />
            <YAxis
              width={52}
              domain={[0, Math.ceil(domainMax)]}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'rgb(var(--ink-subtle))', fontSize: 11 }}
              tickFormatter={(value) => formatNumber(value, { maximumFractionDigits: 0 })}
            />
            <Tooltip content={<ReturnTooltip />} />
            <Area
              type="monotone"
              dataKey="cumulative"
              name="Revenus cumulés"
              stroke="#10B981"
              strokeWidth={2.5}
              fill="url(#cumulative-fill)"
              animationDuration={700}
            />
            <Line
              type="monotone"
              dataKey="invested"
              name="Capital investi"
              stroke="#6366F1"
              strokeWidth={2}
              strokeDasharray="6 5"
              dot={false}
              animationDuration={700}
            />
            {breakEven ? (
              <ReferenceDot
                x={breakEven.label}
                y={breakEven.cumulative}
                r={5.5}
                fill="#C9A227"
                stroke="#FFFFFF"
                strokeWidth={2}
                ifOverflow="visible"
              />
            ) : null}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-brand-emerald-500" aria-hidden="true" /> Cumul perçu
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0 w-4 border-t-2 border-dashed border-brand-indigo-500" aria-hidden="true" /> Capital investi
        </span>
        <span className="ml-auto font-semibold text-ink">ROI {formatPercent(roiPercent, 2)}</span>
      </div>
      <p className="mt-1 text-2xs text-ink-subtle">
        {breakEven
          ? `Point d'équilibre atteint en ${breakEven.fullLabel}.`
          : "Point d'équilibre non atteint sur la période affichée."}
      </p>
    </div>
  );
}

export default CumulativeReturnChart;
