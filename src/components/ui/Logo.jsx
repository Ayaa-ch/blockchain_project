import { useId } from 'react';
import { cn } from '../../lib/cn.js';

/**
 * Logo Valorim (icône SVG + nom). `tone="light"` pour les fonds bleu nuit.
 * Les fichiers statiques équivalents sont dans public/images/logo.svg et public/favicon.svg.
 */
export function Logo({ showText = true, tone = 'default', className, iconClassName, textClassName }) {
  const rawId = useId();
  const prefix = `logo-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg
        viewBox="0 0 40 40"
        className={cn('h-9 w-9 shrink-0', iconClassName)}
        role="img"
        aria-label="Valorim"
      >
        <defs>
          <linearGradient id={`${prefix}-bg`} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#163A63" />
            <stop offset="1" stopColor="#0B2039" />
          </linearGradient>
          <linearGradient id={`${prefix}-tower`} x1="20" y1="12" x2="27" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#34D399" />
            <stop offset="1" stopColor="#10B981" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="11" fill={`url(#${prefix}-bg)`} />
        <rect x="0.5" y="0.5" width="39" height="39" rx="10.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.08" />
        {/* Tour gauche (blanche) */}
        <path d="M10.5 30V18.2L17 14.4V30H10.5Z" fill="#FFFFFF" />
        <rect x="12.3" y="19.4" width="1.7" height="2.4" rx="0.4" fill="#0F2A4A" />
        <rect x="12.3" y="23.6" width="1.7" height="2.4" rx="0.4" fill="#0F2A4A" />
        <rect x="14.8" y="19.4" width="1.2" height="2.4" rx="0.4" fill="#0F2A4A" opacity="0.55" />
        <rect x="14.8" y="23.6" width="1.2" height="2.4" rx="0.4" fill="#0F2A4A" opacity="0.55" />
        {/* Tour droite (émeraude) */}
        <path d="M19 30V13.2L26.5 17.4V30H19Z" fill={`url(#${prefix}-tower)`} />
        <rect x="20.8" y="19" width="1.6" height="2.4" rx="0.4" fill="#06251C" opacity="0.75" />
        <rect x="23.4" y="19" width="1.6" height="2.4" rx="0.4" fill="#06251C" opacity="0.75" />
        <rect x="20.8" y="23.2" width="1.6" height="2.4" rx="0.4" fill="#06251C" opacity="0.75" />
        <rect x="23.4" y="23.2" width="1.6" height="2.4" rx="0.4" fill="#06251C" opacity="0.75" />
        {/* Ligne d'or (sol premium) */}
        <path d="M8 30.5H32" stroke="#C9A227" strokeWidth="2.2" strokeLinecap="round" />
        {/* Étoile d'or */}
        <path d="M29.6 9.4l0.9 2.1 2.1 0.9-2.1 0.9-0.9 2.1-0.9-2.1-2.1-0.9 2.1-0.9 0.9-2.1Z" fill="#E2C163" />
      </svg>
      {showText ? (
        <span
          className={cn(
            'font-display text-[1.45rem] font-bold leading-none tracking-tight',
            tone === 'light' ? 'text-white' : 'text-ink',
            textClassName,
          )}
        >
          Valorim
        </span>
      ) : null}
    </span>
  );
}

export default Logo;
