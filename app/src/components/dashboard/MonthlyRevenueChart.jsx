import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import env from '@/config/env.js';
import { formatNumber } from '@/services';
import { DATA_COLORS } from '@/lib/analytics.js';
import { cn } from '@/lib/cn.js';
import { Skeleton } from '@/components/ui/Skeleton.jsx';

const RANGES = [
  { value: 3, label: '3 mois' },
  { value: 6, label: '6 mois' },
  { value: 12, label: '12 mois' },
];

const tokenText = (value) =>
  `${formatNumber(value, { maximumFractionDigits: 2 })}\u202F${env.paymentTokenSymbol}`;

function ChartTooltip({ active, payload, properties }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  const titleById = new Map(properties.map((property) => [property.propertyId, property.title]));

  return (
    <div className="min-w-[200px] rounded-2xl border border-line bg-raised/95 p-3 text-xs shadow-card backdrop-blur-sm">
      <p className="font-semibold capitalize text-ink">{row.fullLabel}</p>
      <p className="amount mt-1 text-sm font-bold text-ink">{tokenText(row.total)}</p>
      <ul className="mt-2 space-y-1">
        {properties.map((property, index) => {
          const value = Number(row[property.propertyId] || 0);
          if (value <= 0) return null;
          return (
            <li key={property.propertyId} className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-1.5 text-ink-muted">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: DATA_COLORS[index % DATA_COLORS.length] }}
                />
                <span className="truncate">{titleById.get(property.propertyId) || property.title}</span>
              </span>
              <span className="amount shrink-0 font-medium text-ink">{tokenText(value)}</span>
            </li>
          );
        })}
      </ul>
      {row.pending > 0 ? (
        <p className="mt-2 border-t border-line pt-1.5 text-ink-subtle">
          En attente ce mois : <span className="amount font-medium text-brand-warning-700 dark:text-brand-warning-300">{tokenText(row.pending)}</span>
        </p>
      ) : null}
    </div>
  );
}

/**
 * Revenus mensuels en barres empilées par bien, avec sélecteur 3/6/12 mois,
 * ligne de moyenne en pointillé et infobulle détaillée.
 */
export function MonthlyRevenueChart({ buckets = [], properties = [], average = 0, isLoading = false, className }) {
  const [range, setRange] = useState(12);

  const chartData = useMemo(
    () =>
      buckets.slice(-range).map((bucket) => ({
        label: bucket.label,
        fullLabel: bucket.fullLabel,
        total: bucket.total,
        pending: bucket.pending,
        ...bucket.byProperty,
      })),
    [buckets, range],
  );

  const hasData = properties.length > 0 && chartData.some((row) => row.total > 0);

  return (
    <div className={className}>
      <div className="mb-3 flex flex-wrap items-center justify-end gap-1" role="group" aria-label="Période affichée">
        {RANGES.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setRange(option.value)}
            aria-pressed={range === option.value}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald',
              range === option.value
                ? 'bg-ink text-surface shadow-xs dark:bg-white dark:text-navy-950'
                : 'text-ink-muted hover:bg-subtle',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Skeleton className="h-[260px] w-full rounded-2xl" />
      ) : !hasData ? (
        <div className="flex h-[260px] items-center justify-center rounded-2xl border border-dashed border-line/70 bg-subtle/30 px-6 text-center">
          <p className="max-w-xs text-sm text-ink-muted">
            Aucun revenu sur la période. Les distributions de loyers apparaîtront ici.
          </p>
        </div>
      ) : (
        <>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -12 }} barCategoryGap="26%">
                <CartesianGrid vertical={false} strokeDasharray="4 6" stroke="rgb(var(--line))" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'rgb(var(--ink-subtle))', fontSize: 11 }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  width={48}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'rgb(var(--ink-subtle))', fontSize: 11 }}
                  tickFormatter={(value) => formatNumber(value, { maximumFractionDigits: 0 })}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  content={<ChartTooltip properties={properties} />}
                />
                <ReferenceLine
                  y={average}
                  stroke="#6366F1"
                  strokeDasharray="5 5"
                  strokeOpacity={0.7}
                  ifOverflow="extendDomain"
                />
                {properties.map((property, index) => (
                  <Bar
                    key={property.propertyId}
                    dataKey={property.propertyId}
                    stackId="revenue"
                    name={property.title}
                    fill={DATA_COLORS[index % DATA_COLORS.length]}
                    maxBarSize={34}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
            {properties.map((property, index) => (
              <span key={property.propertyId} className="inline-flex items-center gap-1.5 text-2xs text-ink-muted">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: DATA_COLORS[index % DATA_COLORS.length] }}
                  aria-hidden="true"
                />
                {property.title}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 text-2xs text-ink-subtle">
              <span className="h-0 w-4 border-t border-dashed border-brand-indigo-500" aria-hidden="true" />
              moyenne mensuelle
            </span>
          </div>
        </>
      )}
    </div>
  );
}

export default MonthlyRevenueChart;
