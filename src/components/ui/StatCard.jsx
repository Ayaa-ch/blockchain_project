import { useId } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { Card } from './Card.jsx';
import { Skeleton } from './Skeleton.jsx';

const ACCENTS = {
  emerald: {
    icon: 'bg-brand-emerald-50 text-brand-emerald-700 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-300',
    stroke: '#10B981',
  },
  indigo: {
    icon: 'bg-brand-indigo-50 text-brand-indigo-700 dark:bg-brand-indigo-500/10 dark:text-brand-indigo-300',
    stroke: '#6366F1',
  },
  navy: {
    icon: 'bg-navy-50 text-navy-700 dark:bg-navy-400/10 dark:text-navy-200',
    stroke: '#3F6B9A',
  },
  gold: {
    icon: 'bg-brand-gold-50 text-brand-gold-700 dark:bg-brand-gold-500/10 dark:text-brand-gold-300',
    stroke: '#C9A227',
  },
  amber: {
    icon: 'bg-brand-warning-50 text-brand-warning-700 dark:bg-brand-warning-500/10 dark:text-brand-warning-300',
    stroke: '#F59E0B',
  },
};

const TREND_TONES = {
  positive: 'bg-brand-emerald-50 text-brand-emerald-800 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-300',
  negative: 'bg-brand-danger-50 text-brand-danger-700 dark:bg-brand-danger-500/10 dark:text-brand-danger-300',
  warning: 'bg-brand-warning-50 text-brand-warning-800 dark:bg-brand-warning-500/10 dark:text-brand-warning-300',
  neutral: 'bg-subtle text-ink-muted',
};

/** Mini-courbe SVG (sparkline) utilisée dans les cartes de synthèse. */
function Sparkline({ values = [], stroke = '#10B981', id }) {
  const points = values.map((value) => (Number.isFinite(Number(value)) ? Number(value) : 0));
  if (points.length < 2) return null;
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = max - min || 1;
  const coordinates = points.map((value, index) => {
    const x = (index / (points.length - 1)) * 100;
    const y = 30 - ((value - min) / span) * 26;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const line = coordinates.join(' ');
  const area = `0,32 ${line} 100,32`;

  return (
    <svg
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      className="h-9 w-full"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${id}-fill)`} />
      <polyline
        points={line}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * Carte de synthèse : libellé, grande valeur, icône, tendance et sparkline optionnelle.
 */
export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  trend,
  accent = 'navy',
  spark,
  loading = false,
  className,
  valueClassName,
}) {
  const gradientId = useId().replace(/[^a-zA-Z0-9]/g, '');

  if (loading) {
    return (
      <Card className={cn('p-5', className)}>
        <div className="flex items-start justify-between gap-4" aria-hidden="true">
          <div className="flex-1 space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-11 w-11 rounded-2xl" />
        </div>
      </Card>
    );
  }

  const accentStyle = ACCENTS[accent] || ACCENTS.navy;
  const trendTone = trend?.tone || (trend?.positive === false ? 'negative' : trend?.positive ? 'positive' : 'neutral');
  const TrendIcon = trendTone === 'negative' ? TrendingDown : TrendingUp;

  return (
    <Card
      className={cn(
        'group relative overflow-hidden p-5 transition-all duration-300 ease-smooth hover:-translate-y-0.5 hover:shadow-card',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">{label}</p>
          <p
            className={cn(
              'amount mt-2 font-display text-[2.125rem] font-bold leading-none tracking-tight text-ink sm:text-[2.375rem]',
              valueClassName,
            )}
          >
            {value}
          </p>
          {hint ? <p className="mt-2 text-xs leading-relaxed text-ink-muted">{hint}</p> : null}
        </div>
        {Icon ? (
          <span
            className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', accentStyle.icon)}
            aria-hidden="true"
          >
            <Icon className="h-5 w-5" />
          </span>
        ) : null}
      </div>

      {Array.isArray(spark) && spark.length > 1 ? (
        <div className="mt-3 -mb-1">
          <Sparkline values={spark} stroke={accentStyle.stroke} id={gradientId} />
        </div>
      ) : null}

      {trend && trend.label ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-semibold', TREND_TONES[trendTone] || TREND_TONES.neutral)}>
            {trendTone === 'positive' || trendTone === 'negative' ? (
              <TrendIcon className="h-3 w-3" aria-hidden="true" />
            ) : null}
            {trend.label}
          </span>
          {trend.caption ? <span className="text-2xs text-ink-subtle">{trend.caption}</span> : null}
        </div>
      ) : null}
    </Card>
  );
}

export default StatCard;
