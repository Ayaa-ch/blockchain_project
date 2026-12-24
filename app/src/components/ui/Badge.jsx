import { cn } from '../../lib/cn.js';

const VARIANTS = {
  neutral: 'border-line bg-subtle/80 text-ink-muted',
  emerald: 'border-brand-emerald-200/70 bg-brand-emerald-50 text-brand-emerald-800 dark:border-brand-emerald-500/25 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-300',
  indigo: 'border-brand-indigo-200/70 bg-brand-indigo-50 text-brand-indigo-800 dark:border-brand-indigo-500/25 dark:bg-brand-indigo-500/10 dark:text-brand-indigo-300',
  gold: 'border-brand-gold-200/70 bg-brand-gold-50 text-brand-gold-800 dark:border-brand-gold-500/25 dark:bg-brand-gold-500/10 dark:text-brand-gold-300',
  navy: 'border-navy-200/70 bg-navy-50 text-navy-800 dark:border-navy-400/25 dark:bg-navy-400/10 dark:text-navy-200',
  warning: 'border-brand-warning-200/70 bg-brand-warning-50 text-brand-warning-800 dark:border-brand-warning-500/25 dark:bg-brand-warning-500/10 dark:text-brand-warning-300',
  danger: 'border-brand-danger-200/70 bg-brand-danger-50 text-brand-danger-700 dark:border-brand-danger-500/25 dark:bg-brand-danger-500/10 dark:text-brand-danger-300',
  outline: 'border-line bg-transparent text-ink-muted',
  'solid-light': 'border-white/60 bg-white/95 text-navy-900 shadow-soft backdrop-blur-sm',
  'solid-dark': 'border-white/15 bg-navy-950/75 text-white backdrop-blur-sm',
};

/**
 * Badge / pastille de statut, arrondi, sans bordure marquée.
 * @param {{children: React.ReactNode, variant?: keyof typeof VARIANTS, size?: 'sm'|'md', icon?: React.ComponentType, dot?: boolean, className?: string}} props
 */
export function Badge({ children, variant = 'neutral', size = 'md', icon: Icon, dot = false, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-semibold leading-none',
        size === 'sm' ? 'px-2 py-1 text-2xs' : 'px-2.5 py-1 text-xs',
        VARIANTS[variant] || VARIANTS.neutral,
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> : null}
      {Icon ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

export default Badge;
