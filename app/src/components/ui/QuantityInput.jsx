import { Minus, Plus } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { formatNumber } from '../../lib/format.js';

/**
 * Sélecteur de quantité entière (parts) : boutons −/+, saisie directe, raccourcis et bouton Max.
 *
 * @param {{
 *   value: number,
 *   onChange: (next: number) => void,
 *   min?: number,
 *   max?: number|null,
 *   disabled?: boolean,
 *   id?: string,
 *   label?: string,
 *   quickValues?: number[],
 *   helperText?: string
 * }} props
 */
export function QuantityInput({
  value = 0,
  onChange,
  min = 1,
  max = null,
  disabled = false,
  id = 'quantity',
  label = 'Quantité de parts',
  quickValues = [1, 5, 10, 25],
  helperText,
}) {
  const hasMax = typeof max === 'number' && Number.isFinite(max);
  const upperBound = hasMax ? Math.max(0, Math.floor(max)) : Number.MAX_SAFE_INTEGER;
  const safeValue = Math.max(0, Math.min(upperBound, Math.floor(Number(value) || 0)));

  const commit = (next) => {
    if (disabled) return;
    const numeric = Number.isFinite(Number(next)) ? Math.floor(Number(next)) : 0;
    onChange(Math.max(0, Math.min(upperBound, numeric)));
  };

  const handleInput = (event) => {
    const digits = event.target.value.replace(/[^\d]/g, '');
    if (digits === '') {
      commit(0);
      return;
    }
    commit(Number(digits));
  };

  const handleBlur = () => {
    if (safeValue === 0 && upperBound >= min) commit(Math.min(min, upperBound));
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        {hasMax ? (
          <span className="text-xs font-medium text-ink-subtle">
            {formatNumber(max)} disponible{max > 1 ? 's' : ''}
          </span>
        ) : null}
      </div>

      <div
        className={cn(
          'flex items-stretch overflow-hidden rounded-2xl border border-line/70 bg-raised shadow-xs transition-shadow duration-200 focus-within:border-brand-emerald focus-within:ring-2 focus-within:ring-brand-emerald/20',
          disabled && 'opacity-60',
        )}
      >
        <button
          type="button"
          onClick={() => commit(safeValue - 1)}
          disabled={disabled || safeValue <= Math.max(1, min)}
          aria-label="Diminuer la quantité"
          className="flex h-12 w-12 shrink-0 items-center justify-center text-ink-muted transition-colors duration-150 hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-emerald disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          pattern="[0-9]*"
          value={safeValue === 0 ? '' : String(safeValue)}
          onChange={handleInput}
          onBlur={handleBlur}
          onFocus={(event) => event.target.select()}
          disabled={disabled}
          placeholder="0"
          aria-label={label}
          className="h-12 w-full min-w-0 flex-1 border-x border-line bg-transparent text-center text-lg font-bold tabular-nums text-ink placeholder:text-ink-subtle focus:outline-none disabled:cursor-not-allowed"
        />
        <button
          type="button"
          onClick={() => commit(safeValue + 1 > 0 ? safeValue + 1 : min)}
          disabled={disabled || safeValue >= upperBound}
          aria-label="Augmenter la quantité"
          className="flex h-12 w-12 shrink-0 items-center justify-center text-ink-muted transition-colors duration-150 hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-emerald disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {quickValues.length > 0 || hasMax ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {quickValues.map((quick) => {
            const isDisabled = disabled || quick > upperBound;
            const isActive = safeValue === quick;
            return (
              <button
                key={quick}
                type="button"
                onClick={() => commit(quick)}
                disabled={isDisabled}
                aria-pressed={isActive}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald disabled:cursor-not-allowed disabled:opacity-40',
                  isActive
                    ? 'border-brand-emerald-500 bg-brand-emerald-50 text-brand-emerald-800 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-300'
                    : 'border-line text-ink-muted hover:border-navy-300 hover:text-ink',
                )}
              >
                {quick}
              </button>
            );
          })}
          {hasMax && upperBound > 0 ? (
            <button
              type="button"
              onClick={() => commit(upperBound)}
              disabled={disabled || safeValue === upperBound}
              className="ml-auto rounded-lg px-2 py-1 text-xs font-semibold text-brand-emerald-700 transition-colors duration-150 hover:bg-brand-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald disabled:opacity-40 dark:text-brand-emerald-300 dark:hover:bg-brand-emerald-500/10"
            >
              Max ({formatNumber(upperBound)})
            </button>
          ) : null}
        </div>
      ) : null}

      {helperText ? <p className="mt-2 text-xs text-ink-muted">{helperText}</p> : null}
    </div>
  );
}

export default QuantityInput;
