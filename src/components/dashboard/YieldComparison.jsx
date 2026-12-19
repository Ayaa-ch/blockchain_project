import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatPercent } from '@/services';
import { Skeleton } from '@/components/ui/Skeleton.jsx';

function YieldTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-2xl border border-line bg-raised/95 p-3 text-xs shadow-card backdrop-blur-sm">
      <p className="font-semibold text-ink">{row.title}</p>
      <p className="mt-1 text-ink-muted">
        Rendement indicatif : <span className="font-semibold text-ink">{formatPercent(row.value, 1)}</span>
      </p>
    </div>
  );
}

const shorten = (text, max = 18) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/**
 * Comparaison des rendements indicatifs par bien (barres horizontales classées)
 * avec ligne de référence de la moyenne de la plateforme.
 */
export function YieldComparison({ data = [], average = 0, isLoading = false, className }) {
  if (isLoading) return <Skeleton className="h-[220px] w-full rounded-2xl" />;
  if (data.length === 0) {
    return (
      <p className="flex h-[220px] items-center justify-center rounded-2xl border border-dashed border-line/70 bg-subtle/30 px-6 text-center text-sm text-ink-muted">
        Aucun bien détenu à comparer.
      </p>
    );
  }

  const max = Math.max(10, Math.ceil(Math.max(...data.map((row) => row.value), average) + 1));

  return (
    <div className={className}>
      <div style={{ height: Math.max(160, data.length * 44 + 28) }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 4, right: 36, bottom: 0, left: 0 }}
            barCategoryGap="22%"
          >
            <XAxis
              type="number"
              domain={[0, max]}
              hide
            />
            <YAxis
              type="category"
              dataKey="title"
              width={104}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'rgb(var(--ink-muted))', fontSize: 11 }}
              tickFormatter={(value) => shorten(value)}
            />
            <Tooltip cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }} content={<YieldTooltip />} />
            <ReferenceLine
              x={average}
              stroke="#6366F1"
              strokeDasharray="4 4"
              strokeOpacity={0.8}
              ifOverflow="extendDomain"
            />
            <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={16} animationDuration={650}>
              {data.map((row) => (
                <Cell key={row.propertyId} fill={row.color} />
              ))}
              <LabelList
                dataKey="value"
                position="right"
                formatter={(value) => formatPercent(value, 1)}
                style={{ fill: 'rgb(var(--ink-muted))', fontSize: 11, fontWeight: 600 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 flex items-center gap-1.5 text-2xs text-ink-muted">
        <span className="h-0 w-4 border-t border-dashed border-brand-indigo-500" aria-hidden="true" />
        Moyenne de la plateforme : {formatPercent(average, 1)}
      </p>
    </div>
  );
}

export default YieldComparison;
