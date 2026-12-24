import { useId } from 'react';
import { cn } from '@/lib/cn.js';

/**
 * Mini-courbe SVG autonome (sparkline) avec dégradé optionnel.
 * @param {{values: number[], stroke?: string, className?: string, height?: number, area?: boolean, strokeWidth?: number}} props
 */
export function Sparkline({
  values = [],
  stroke = '#10B981',
  className,
  height = 48,
  area = true,
  strokeWidth = 2,
}) {
  const gradientId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const points = values.map((value) => (Number.isFinite(Number(value)) ? Number(value) : 0));
  if (points.length < 2) return null;

  const max = Math.max(...points);
  const min = Math.min(...points, 0);
  const span = max - min || 1;
  const coordinates = points.map((value, index) => {
    const x = (index / (points.length - 1)) * 100;
    const y = 94 - ((value - min) / span) * 88;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const line = coordinates.join(' ');

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={cn('w-full', className)}
      style={{ height }}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      {area ? <polygon points={`0,100 ${line} 100,100`} fill={`url(#${gradientId})`} /> : null}
      <polyline
        points={line}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export default Sparkline;
