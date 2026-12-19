import { cn } from '../../lib/cn.js';
import { formatPercent } from '../../lib/format.js';

const TONES = {
  emerald: 'bg-gradient-to-r from-brand-emerald-600 to-brand-emerald-400',
  indigo: 'bg-gradient-to-r from-brand-indigo-600 to-brand-indigo-400',
  gold: 'bg-gradient-to-r from-brand-gold-600 to-brand-gold-300',
  amber: 'bg-gradient-to-r from-brand-warning-600 to-brand-warning-400',
  navy: 'bg-gradient-to-r from-navy-800 to-navy-500',
  danger: 'bg-gradient-to-r from-brand-danger-700 to-brand-danger-500',
};

const SIZES = { sm: 'h-1.5', md: 'h-2', lg: 'h-3' };

/**
 * Barre de progression accessible.
 * `tone="auto"` colore la barre selon le niveau de remplissage (émeraude → or → ambre → bleu nuit).
 */
export function ProgressBar({
  value = 0,
  tone = 'auto',
  size = 'md',
  showLabel = false,
  label = 'Progression',
  className,
  trackClassName,
  labelClassName,
}) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const resolvedTone =
    tone === 'auto'
      ? clamped >= 100
        ? 'navy'
        : clamped >= 90
          ? 'amber'
          : clamped >= 70
            ? 'gold'
            : 'emerald'
      : tone;

  return (
    <div className={className}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped)}
        aria-valuetext={`${formatPercent(clamped, 0)}`}
        className={cn(
          'relative w-full overflow-hidden rounded-full bg-subtle dark:bg-navy-800',
          SIZES[size] || SIZES.md,
          trackClassName,
        )}
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-500 ease-smooth',
            TONES[resolvedTone] || TONES.emerald,
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel ? (
        <div className={cn('mt-1.5 flex justify-between text-xs font-medium text-ink-muted', labelClassName)}>
          <span>{label}</span>
          <span className="amount">{formatPercent(clamped, 0)}</span>
        </div>
      ) : null}
    </div>
  );
}

export default ProgressBar;
