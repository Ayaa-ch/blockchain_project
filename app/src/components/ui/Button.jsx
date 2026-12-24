import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn.js';

const BASE =
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-all duration-200 ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 active:scale-[0.98]';

const VARIANTS = {
  primary:
    'bg-gradient-to-br from-brand-emerald-500 to-brand-emerald-700 text-white shadow-glow hover:from-brand-emerald-400 hover:to-brand-emerald-600 hover:shadow-[0_18px_40px_-14px_rgba(16,185,129,0.55)] dark:from-brand-emerald-400 dark:to-brand-emerald-500 dark:text-navy-950 dark:hover:from-brand-emerald-300 dark:hover:to-brand-emerald-400',
  accent:
    'bg-brand-navy text-white shadow-soft hover:bg-navy-800 hover:shadow-card dark:bg-brand-indigo-500 dark:text-white dark:hover:bg-brand-indigo-400',
  gold:
    'bg-brand-gold-500 text-navy-950 shadow-soft hover:bg-brand-gold-400 hover:shadow-gold-glow',
  secondary:
    'border border-line bg-raised text-ink shadow-xs hover:border-navy-200 hover:bg-subtle hover:shadow-soft dark:hover:border-navy-500',
  ghost: 'text-ink-muted hover:bg-subtle hover:text-ink',
  danger: 'bg-brand-danger-600 text-white shadow-soft hover:bg-brand-danger-700',
  'outline-light':
    'border border-white/25 bg-white/5 text-white backdrop-blur-sm hover:border-white/50 hover:bg-white/15',
  link: 'h-auto rounded-md px-0 text-brand-emerald-700 underline-offset-4 hover:underline dark:text-brand-emerald-300',
};

const SIZES = {
  xs: 'h-8 px-3 text-xs',
  sm: 'h-9 px-3.5 text-sm',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-base',
  icon: 'h-10 w-10 p-0',
  'icon-sm': 'h-8 w-8 p-0',
};

/**
 * Bouton unique de l'application (variantes, tailles, état loading, disabled).
 * - Avec `to` : rendu en <Link> React Router (sauf si disabled).
 * - Avec `href` : rendu en <a> (target="_blank" + rel par défaut pour les liens externes).
 */
export const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    loadingText,
    disabled = false,
    leftIcon: LeftIcon,
    rightIcon: RightIcon,
    fullWidth = false,
    className,
    type = 'button',
    to,
    href,
    target,
    rel,
    ...rest
  },
  ref,
) {
  const isDisabled = disabled || loading;
  const classes = cn(
    BASE,
    VARIANTS[variant] || VARIANTS.primary,
    variant === 'link' ? 'text-sm' : SIZES[size] || SIZES.md,
    fullWidth && 'w-full',
    className,
  );

  const content = (
    <>
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : LeftIcon ? (
        <LeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{loading && loadingText ? loadingText : children}</span>
      {!loading && RightIcon ? <RightIcon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
    </>
  );

  if (to !== undefined && to !== null && !isDisabled) {
    return (
      <Link ref={ref} to={to} className={classes} {...rest}>
        {content}
      </Link>
    );
  }

  if (href !== undefined && !isDisabled) {
    const isExternal = /^https?:\/\//i.test(href);
    return (
      <a
        ref={ref}
        href={href}
        className={classes}
        target={target ?? (isExternal ? '_blank' : undefined)}
        rel={rel ?? (isExternal ? 'noopener noreferrer' : undefined)}
        {...rest}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...rest}
    >
      {content}
    </button>
  );
});

export default Button;
