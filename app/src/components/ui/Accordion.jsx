import { useState } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '../../lib/cn.js';

/**
 * Accordéon accessible (FAQ). Un seul panneau ouvert à la fois.
 * @param {{items: Array<{id: string, question: string, answer: string}>, defaultOpenId?: string|null, idPrefix?: string, className?: string}} props
 */
export function Accordion({ items, defaultOpenId = null, idPrefix = 'faq', className }) {
  const [openId, setOpenId] = useState(defaultOpenId);

  return (
    <div className={cn('divide-y divide-line/70 overflow-hidden rounded-3xl border border-line/60 bg-raised shadow-soft', className)}>
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id}>
            <h3>
              <button
                type="button"
                id={`${idPrefix}-button-${item.id}`}
                aria-expanded={isOpen}
                aria-controls={`${idPrefix}-panel-${item.id}`}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors duration-150 hover:bg-subtle/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-emerald sm:px-6 sm:py-5"
              >
                <span className="font-sans text-[0.95rem] font-semibold leading-snug text-ink sm:text-base">
                  {item.question}
                </span>
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ease-smooth',
                    isOpen
                      ? 'rotate-45 border-brand-emerald-500 bg-brand-emerald-500 text-white'
                      : 'border-line bg-raised text-ink-muted',
                  )}
                  aria-hidden="true"
                >
                  <Plus className="h-4 w-4" />
                </span>
              </button>
            </h3>
            <div
              id={`${idPrefix}-panel-${item.id}`}
              role="region"
              aria-labelledby={`${idPrefix}-button-${item.id}`}
              className={cn(
                'grid transition-all duration-200 ease-smooth',
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
              )}
            >
              <div className="overflow-hidden">
                <p className="px-5 pb-5 text-sm leading-relaxed text-ink-muted sm:px-6 sm:pb-6 sm:pr-16">
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default Accordion;
