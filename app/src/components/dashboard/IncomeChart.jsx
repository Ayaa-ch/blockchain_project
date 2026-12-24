import { useId } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { cn } from '@/lib/cn.js';
import { env } from '@/config/env.js';
import { formatNumber } from '@/services/index.js';

/** Infobulle française du graphique de revenus. */
function IncomeTooltip({ active, payload, label }) {
  if (!active || !Array.isArray(payload) || payload.length === 0) return null;
  const value = Number(payload[0]?.value);
  if (!Number.isFinite(value)) return null;
  return (
    <div className="rounded-xl border border-line bg-raised px-3 py-2 shadow-card">
      <p className="text-xs font-medium text-ink-subtle">{label}</p>
      <p className="mt-0.5 font-display text-sm font-semibold tabular-nums text-ink">
        {formatNumber(value, { maximumFractionDigits: 2 })}
        {'\u202F'}
        {env.paymentTokenSymbol}
      </p>
    </div>
  );
}

/**
 * Graphique en aire des revenus locatifs perçus sur les derniers mois.
 *
 * @param {{
 *   data?: Array<{key: string, label: string, amount: number}>,
 *   isLoading?: boolean,
 *   className?: string
 * }} props
 */
export function IncomeChart({ data = [], isLoading = false, className }) {
  const gradientId = `income-gradient-${useId().replace(/:/g, '')}`;
  const safeData = Array.isArray(data) ? data : [];

  if (isLoading) {
    return <Skeleton className={cn('h-[280px] w-full rounded-xl', className)} />;
  }

  return (
    <div className={cn('w-full', className)}>
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={safeData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            strokeDasharray="4 6"
            stroke="rgb(var(--line))"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'rgb(var(--ink-subtle))', fontSize: 12 }}
            dy={6}
            interval="preserveStartEnd"
          />
          <YAxis
            width={48}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'rgb(var(--ink-subtle))', fontSize: 12 }}
            tickFormatter={(value) => formatNumber(value, { maximumFractionDigits: 0 })}
          />
          <Tooltip
            content={<IncomeTooltip />}
            cursor={{ stroke: 'rgb(var(--line))', strokeWidth: 1, strokeDasharray: '4 6' }}
          />
          <Area
            type="monotone"
            dataKey="amount"
            stroke="#10B981"
            strokeWidth={2.5}
            fill={`url(#${gradientId})`}
            activeDot={{ r: 4, stroke: '#10B981', strokeWidth: 2, fill: '#FFFFFF' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default IncomeChart;
