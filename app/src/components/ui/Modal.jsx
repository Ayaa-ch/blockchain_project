import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn.js';

const SIZES = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
  screen: 'sm:max-w-6xl',
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modale accessible (portail, focus trap, fermeture Échap / clic extérieur, scroll lock).
 * Sur mobile elle s'affiche comme une feuille basse ; sur desktop comme une boîte centrée.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  hideHeader = false,
  hideClose = false,
  closeOnBackdrop = true,
  closeLabel = 'Fermer',
  panelClassName,
  bodyClassName,
  headerClassName,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;

    previousFocusRef.current =
      typeof document !== 'undefined' ? document.activeElement : null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      if (panel.contains(document.activeElement)) return;
      const target = panel.querySelector('[data-autofocus]') || panel;
      target.focus?.({ preventScroll: true });
    }, 40);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (element) => element.offsetParent !== null || element === document.activeElement,
      );
      if (focusables.length === 0) {
        event.preventDefault();
        panel.focus?.();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
      const previous = previousFocusRef.current;
      if (previous && typeof previous.focus === 'function' && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="absolute inset-0 animate-fade-in bg-navy-950/60 backdrop-blur-md"
        aria-hidden="true"
        onClick={() => {
          if (closeOnBackdrop) onCloseRef.current?.();
        }}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex max-h-[92vh] w-full animate-fade-in-scale flex-col overflow-hidden rounded-t-3xl border border-line/70 bg-raised shadow-float focus:outline-none sm:rounded-3xl',
          SIZES[size] || SIZES.md,
          panelClassName,
        )}
      >
        {!hideHeader ? (
          <div
            className={cn(
              'flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6 sm:py-5',
              headerClassName,
            )}
          >
            <div className="min-w-0">
              {title ? (
                <h2 id={titleId} className="font-display text-xl font-bold leading-tight tracking-tight text-ink">
                  {title}
                </h2>
              ) : null}
              {description ? (
                <p id={descriptionId} className="mt-1 text-sm leading-relaxed text-ink-muted">
                  {description}
                </p>
              ) : null}
            </div>
            {!hideClose ? (
              <button
                type="button"
                onClick={() => onCloseRef.current?.()}
                aria-label={closeLabel}
                className="-mr-1 -mt-1 shrink-0 rounded-lg p-2 text-ink-subtle transition-colors duration-150 hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}

        <div className={cn('min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6', bodyClassName)}>
          {children}
        </div>

        {footer ? (
          <div className="flex flex-col-reverse gap-2 border-t border-line/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            {footer}
          </div>
        ) : null}

        {!hideHeader || !hideClose ? null : (
          <button
            type="button"
            onClick={() => onCloseRef.current?.()}
            aria-label={closeLabel}
            className="absolute right-3 top-3 z-20 rounded-full bg-navy-950/60 p-2.5 text-white backdrop-blur-sm transition-colors duration-150 hover:bg-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}

export default Modal;
