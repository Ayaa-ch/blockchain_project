import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PieChart as PieIcon, LayoutGrid } from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  Treemap,
} from 'recharts';
import { formatEthAmount, formatNumber, formatPercent } from '@/services';
import { cn } from '@/lib/cn.js';
import { Tabs } from '@/components/ui/Tabs.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';

const tokenText = (value) =>
  `${formatNumber(value, { maximumFractionDigits: 4 })}\u202FETH`;

function AllocationTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-2xl border border-line bg-raised/95 p-2.5 text-xs shadow-card backdrop-blur-sm">
      <p className="font-semibold text-ink">{row.name}</p>
      <p className="amount mt-0.5 text-ink-muted">{tokenText(row.value)}</p>
    </div>
  );
}

function TreemapCell({ x, y, width, height, index, data = [], onSelect }) {
  const item = data[index];
  if (!item || width < 2 || height < 2) return null;
  const percent = item.percent || 0;
  return (
    <g
      className="cursor-pointer outline-none"
      onClick={() => onSelect(item.propertyId)}
      role="button"
      tabIndex={0}
      aria-label={`${item.name}, ${formatPercent(percent, 1)} du portefeuille`}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(item.propertyId);
        }
      }}
    >
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={10}
        fill={item.color}
        fillOpacity={0.92}
        stroke="rgb(var(--surface-raised))"
        strokeWidth={3}
      />
      {width > 78 && height > 34 ? (
        <text x={x + 10} y={y + 21} fill="#fff" fontSize={11} fontWeight={700}>
          {item.name.length > 20 ? `${item.name.slice(0, 19)}…` : item.name}
        </text>
      ) : null}
      {width > 78 && height > 54 ? (
        <text x={x + 10} y={y + 37} fill="rgba(255,255,255,0.85)" fontSize={10}>
          {formatPercent(percent, 1)}
        </text>
      ) : null}
    </g>
  );
}

/**
 * Répartition du portefeuille : anneau ou treemap (onglets), cliquable vers le bien.
 */
export function AllocationViews({ data = [], totalRaw = '0', isLoading = false, className }) {
  const navigate = useNavigate();
  const [view, setView] = useState('donut');

  const total = useMemo(
    () => data.reduce((sum, item) => sum + (Number(item.value) || 0), 0),
    [data],
  );

  const enriched = useMemo(
    () =>
      data.map((item) => ({
        ...item,
        percent: total > 0 ? (Number(item.value) / total) * 100 : 0,
      })),
    [data, total],
  );

  if (isLoading) return <Skeleton className="h-[280px] w-full rounded-2xl" />;
  if (data.length === 0) {
    return (
      <p className="flex h-[280px] items-center justify-center rounded-2xl border border-dashed border-line/70 bg-subtle/30 px-6 text-center text-sm text-ink-muted">
        Aucune allocation : investissez dans un bien pour la voir apparaître.
      </p>
    );
  }

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs
          ariaLabel="Mode de répartition"
          idPrefix="allocation"
          value={view}
          onChange={setView}
          tabs={[
            { id: 'donut', label: 'Anneau', icon: PieIcon },
            { id: 'treemap', label: 'Treemap', icon: LayoutGrid },
          ]}
        />
        <div className="text-right">
          <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
            Valeur totale
          </p>
          <p className="font-display text-lg font-bold text-ink">
            {formatEthAmount(totalRaw)}
          </p>
        </div>
      </div>

      {view === 'donut' ? (
        <div className="relative mt-2 h-[210px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={enriched}
                dataKey="value"
                nameKey="name"
                innerRadius={58}
                outerRadius={86}
                paddingAngle={2}
                cornerRadius={5}
                stroke="none"
                animationDuration={650}
                onClick={(entry) => entry?.payload?.propertyId && navigate(`/properties/${entry.payload.propertyId}`)}
              >
                {enriched.map((item) => (
                  <Cell key={item.propertyId} fill={item.color} className="cursor-pointer" />
                ))}
              </Pie>
              <Tooltip content={<AllocationTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Total
            </span>
            <span className="amount font-display text-lg font-bold text-ink">
              {formatNumber(total, { maximumFractionDigits: 0 })}
              {'\u202F'}
              <span className="text-2xs font-semibold text-ink-subtle">ETH</span>
            </span>
          </div>
        </div>
      ) : (
        <div className="mt-2 h-[210px]">
          <ResponsiveContainer width="100%" height="100%">
            <Treemap
              data={enriched}
              dataKey="value"
              nameKey="name"
              aspectRatio={4 / 3}
              stroke="none"
              content={<TreemapCell data={enriched} onSelect={(id) => navigate(`/properties/${id}`)} />}
              animationDuration={500}
            />
          </ResponsiveContainer>
        </div>
      )}

      <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
        {enriched.map((item) => (
          <li key={item.propertyId}>
            <button
              type="button"
              onClick={() => navigate(`/properties/${item.propertyId}`)}
              className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-xs transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate font-medium text-ink-muted">{item.name}</span>
              <span className={cn('amount shrink-0 font-semibold text-ink')}>
                {formatPercent(item.percent, 1)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default AllocationViews;
