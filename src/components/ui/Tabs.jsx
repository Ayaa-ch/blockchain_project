import { useRef } from 'react';
import { cn } from '../../lib/cn.js';

/**
 * Onglets accessibles (rôles ARIA, navigation clavier ←/→/Home/End).
 * @param {{tabs: Array<{id: string, label: string, icon?: React.ComponentType, count?: number}>, value: string, onChange: (id: string) => void, ariaLabel?: string, className?: string, idPrefix?: string}} props
 */
export function Tabs({ tabs, value, onChange, ariaLabel = 'Onglets', className, idPrefix = 'tabs' }) {
  const refs = useRef([]);

  const handleKeyDown = (event, index) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let nextIndex = index;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = tabs.length - 1;
    onChange(tabs[nextIndex].id);
    refs.current[nextIndex]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full flex-wrap gap-1 rounded-full border border-line/70 bg-subtle/80 p-1',
        className,
      )}
    >
      {tabs.map((tab, index) => {
        const active = tab.id === value;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${tab.id}`}
            aria-selected={active}
            aria-controls={`${idPrefix}-panel-${tab.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all duration-200 ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald',
              active
                ? 'bg-raised text-ink shadow-soft'
                : 'text-ink-muted hover:text-ink',
            )}
          >
            {Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
            {tab.label}
            {tab.count !== undefined ? (
              <span
                className={cn(
                  'amount rounded-full px-1.5 py-0.5 text-2xs font-bold leading-none',
                  active
                    ? 'bg-brand-emerald-50 text-brand-emerald-800 dark:bg-brand-emerald-500/15 dark:text-brand-emerald-300'
                    : 'bg-line text-ink-muted',
                )}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
