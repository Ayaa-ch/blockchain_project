import { cn } from '@/lib/cn.js';

const ARC_LENGTH = Math.PI * 80;

const TONES = {
  emerald: { stroke: '#10B981', text: 'text-brand-emerald-700 dark:text-brand-emerald-300' },
  gold: { stroke: '#C9A227', text: 'text-brand-gold-700 dark:text-brand-gold-300' },
  indigo: { stroke: '#6366F1', text: 'text-brand-indigo-700 dark:text-brand-indigo-300' },
  amber: { stroke: '#F59E0B', text: 'text-brand-warning-700 dark:text-brand-warning-300' },
  navy: { stroke: '#3F6B9A', text: 'text-navy-700 dark:text-navy-200' },
};

/**
 * Jauge semi-circulaire accessible (SVG), utilisée pour le rendement,
 * les parts restantes ou la détention.
 *
 * @param {{
 *   value: number,
 *   max?: number,
 *   display?: string,
 *   label?: string,
 *   sublabel?: string,
 *   tone?: 'emerald'|'gold'|'indigo'|'amber'|'navy',
 *   className?: string
 * }} props
 */
export function Gauge({
  value = 0,
  max = 100,
  display,
  label,
  sublabel,
  tone = 'emerald',
  className,
}) {
  const ratio = Math.max(0, Math.min(1, Number(value) / (Number(max) || 100)));
  const style = TONES[tone] || TONES.emerald;
  const dash = ratio * ARC_LENGTH;

  return (
    <figure className={cn('flex flex-col items-center text-center', className)}>
      <svg viewBox="0 0 200 118" className="w-full max-w-[220px]" role="img" aria-label={label ? `${label} : ${display || `${Math.round(ratio * 100)} %`}` : undefined}>
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="rgb(var(--line))"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke={style.stroke}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${ARC_LENGTH}`}
          style={{ transition: 'stroke-dasharray 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
        <text
          x="100"
          y="82"
          textAnchor="middle"
          fontSize="26"
          fontWeight="700"
          fill="rgb(var(--ink))"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {display || `${Math.round(ratio * 100)} %`}
        </text>
        {sublabel ? (
          <text x="100" y="103" textAnchor="middle" fontSize="10" fill="rgb(var(--ink-subtle))">
            {sublabel}
          </text>
        ) : null}
      </svg>
      {label ? (
        <figcaption className={cn('mt-1 text-xs font-semibold', style.text)}>{label}</figcaption>
      ) : null}
    </figure>
  );
}

export default Gauge;
