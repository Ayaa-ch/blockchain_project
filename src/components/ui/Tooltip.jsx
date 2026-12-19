import { cn } from '../../lib/cn.js';

/**
 * Infobulle légère (survol + focus clavier). Le contenu reste lisible par les lecteurs d'écran via role="tooltip".
 * @param {{content: React.ReactNode, children: React.ReactNode, side?: 'top'|'bottom', className?: string}} props
 */
export function Tooltip({ content, children, side = 'top', className }) {
  if (!content) return children;
  return (
    <span className={cn('group/tooltip relative inline-flex', className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          'pointer-events-none absolute left-1/2 z-50 w-max max-w-[240px] -translate-x-1/2 rounded-lg border border-white/10 bg-navy-950 px-2.5 py-1.5 text-center text-xs font-medium leading-snug text-white opacity-0 shadow-card transition-opacity duration-150 group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100',
          side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
        )}
      >
        {content}
      </span>
    </span>
  );
}

export default Tooltip;
