import { useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import env from '@/config/env.js';
import { formatNumber, formatPercent } from '@/services';
import { Tabs } from '@/components/ui/Tabs.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';

const tokenText = (value, mode) =>
  mode === 'claimed'
    ? `${formatNumber(value, { maximumFractionDigits: 0 })}\u202F${env.paymentTokenSymbol}`
    : `${formatNumber(value, { maximumFractionDigits: 4 })}\u202FETH`;

function PerformanceTooltip({ active, payload, mode }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-2xl border border-line bg-raised/95 p-3 text-xs shadow-card backdrop-blur-sm">
      <p className="font-semibold text-ink">{row.title}</p>
      <p className="mt-1 text-ink-muted">
        {mode === 'claimed' ? 'Revenus perçus' : 'Valeur détenue'} :{' '}
        <span className="font-semibold text-ink">
          {tokenText(mode === 'claimed' ? row.claimed : row.value, mode)}
        </span>
      </p>
      <p className="mt-0.5 text-ink-subtle">Détention : {formatPercent(row.ownershipPercent, 2)}</p>
    </div>
  );
}

/**
 * Performance par bien du portefeuille : bascule Valeur détenue / Revenus perçus.
 */
export function PortfolioPerformanceChart({ data = [], isLoading = false, className }) {
  const [mode, setMode] = useState('value');

  if (isLoading) return <Skeleton className="h-[240px] w-full rounded-2xl" />;
  if (data.length === 0) {
    return (
      <p className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-line/70 bg-subtle/30 px-6 text-center text-sm text-ink-muted">
        Aucune position à comparer.
      </p>
    );
  }

  const chartData = [...data].sort((a, b) =>
    mode === 'claimed' ? b.claimed - a.claimed : b.value - a.value,
  );
  const max = Math.max(...chartData.map((row) => (mode === 'claimed' ? row.claimed : row.value)), 1);

  return (
    <div className={className}>
      <Tabs
        ariaLabel="Indicateur de performance"
        idPrefix="portfolio-perf"
        value={mode}
        onChange={setMode}
        tabs={[
          { id: 'value', label: 'Valeur' },
          { id: 'claimed', label: 'Revenus perçus' },
        ]}
      />
      <div className="mt-3 w-full" style={{ height: Math.max(180, chartData.length * 42 + 20) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={chartData}
            margin={{ top: 4, right: 48, bottom: 0, left: 0 }}
            barCategoryGap="24%"
          >
            <XAxis type="number" domain={[0, max]} hide />
            <YAxis
              type="category"
              dataKey="title"
              width={100}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'rgb(var(--ink-muted))', fontSize: 11 }}
              tickFormatter={(value) => (value.length > 15 ? `${value.slice(0, 14)}…` : value)}
            />
            <Tooltip cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }} content={<PerformanceTooltip mode={mode} />} />
            <Bar dataKey={mode} radius={[0, 6, 6, 0]} maxBarSize={16} animationDuration={600}>
              {chartData.map((row) => (
                <Cell key={row.propertyId} fill={row.color} />
              ))}
              <LabelList
                dataKey={mode}
                position="right"
                formatter={(value) =>
                  formatNumber(value, { maximumFractionDigits: mode === 'claimed' ? 0 : 4 })
                }
                style={{ fill: 'rgb(var(--ink-muted))', fontSize: 11, fontWeight: 600 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default PortfolioPerformanceChart;