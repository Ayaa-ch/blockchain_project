import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, FlaskConical, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/cn.js';
import { useToast } from '@/context/ToastContext.jsx';
import {
  MOCK_SCENARIOS,
  getMockScenario,
  isMockMode,
  resetMockData,
  setMockScenario,
} from '@/services';

function readScenario() {
  const current = getMockScenario();
  return current && MOCK_SCENARIOS[current] ? current : 'default';
}

/**
 * Menu des scénarios de démonstration (visible uniquement en mode mocks).
 * `variant="dropdown"` : bouton + panneau flottant. `variant="inline"` : panneau statique.
 */
export function MockScenarioMenu({ variant = 'dropdown', className }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [scenario, setScenarioState] = useState(readScenario);
  const containerRef = useRef(null);

  // Synchronise le scénario affiché avec les changements effectués ailleurs.
  useEffect(() => {
    const handleChange = (event) => {
      const next = event?.detail?.scenario;
      setScenarioState(next && MOCK_SCENARIOS[next] ? next : readScenario());
    };
    window.addEventListener('valorim:mock-scenario-changed', handleChange);
    return () => window.removeEventListener('valorim:mock-scenario-changed', handleChange);
  }, []);

  // Fermeture du panneau déroulant : clic extérieur + Échap.
  useEffect(() => {
    if (variant !== 'dropdown' || !open) return undefined;
    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [variant, open]);

  if (!isMockMode) return null;

  const current = MOCK_SCENARIOS[scenario] || MOCK_SCENARIOS.default;

  const handleSelect = (key) => {
    const entry = MOCK_SCENARIOS[key];
    if (!entry) return;
    setMockScenario(key);
    setScenarioState(key);
    setOpen(false);
    toast.info(`Scénario « ${entry.label} » activé`, entry.description);
  };

  const handleReset = () => {
    resetMockData();
    toast.success('Données de démo réinitialisées', 'Les biens, soldes et distributions ont été restaurés.');
  };

  const panel = (
    <div
      role="menu"
      aria-label="Scénarios de démonstration"
      className={cn(
        'rounded-2xl border border-line bg-raised p-2 shadow-float',
        variant === 'dropdown'
          ? 'absolute right-0 z-50 mt-2 w-[20rem] max-w-[calc(100vw-2rem)] animate-fade-in-scale'
          : 'w-full',
      )}
    >
      <p className="px-3 pb-2 pt-1 text-2xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">
        Scénarios de démonstration
      </p>
      <ul className="space-y-0.5">
        {Object.entries(MOCK_SCENARIOS).map(([key, item]) => {
          const isActive = key === scenario;
          return (
            <li key={key}>
              <button
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                onClick={() => handleSelect(key)}
                className={cn(
                  'flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald',
                  isActive
                    ? 'bg-brand-emerald-50 dark:bg-brand-emerald-500/10'
                    : 'hover:bg-subtle',
                )}
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                  {isActive ? (
                    <Check
                      className="h-4 w-4 text-brand-emerald-600 dark:text-brand-emerald-300"
                      aria-hidden="true"
                    />
                  ) : null}
                </span>
                <span className="min-w-0">
                  <span
                    className={cn(
                      'block text-sm font-semibold',
                      isActive
                        ? 'text-brand-emerald-800 dark:text-brand-emerald-300'
                        : 'text-ink',
                    )}
                  >
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                    {item.description}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 border-t border-line pt-2">
        <button
          type="button"
          onClick={handleReset}
          className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-ink-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Réinitialiser les données de démo
        </button>
      </div>
    </div>
  );

  if (variant === 'inline') {
    return <div className={cn('w-full', className)}>{panel}</div>;
  }

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Scénario de démonstration : ${current.label}`}
        className={cn(
          'inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald',
          open
            ? 'border-brand-emerald-300 bg-brand-emerald-50 text-brand-emerald-800 dark:border-brand-emerald-500/40 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-300'
            : 'border-line bg-raised text-ink-muted hover:border-navy-300 hover:text-ink dark:hover:border-navy-500',
        )}
      >
        <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Démo</span>
        <span className="hidden max-w-[11rem] truncate font-medium text-ink-subtle md:inline-block">
          · {current.label}
        </span>
        <ChevronDown
          className={cn('h-4 w-4 shrink-0 transition-transform duration-200', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
      {open ? panel : null}
    </div>
  );
}

export default MockScenarioMenu;

