import { useId } from 'react';
import { cn } from '../../lib/cn.js';

/**
 * Illustrations vectorielles locales (aucune image distante).
 * Palette : bleu nuit #0F2A4A, émeraude #10B981, or doux #C9A227, crème.
 * Toutes les illustrations sont décoratives (aria-hidden) sauf si un `title` est fourni.
 */

function useSvgPrefix(name) {
  const raw = useId();
  return `${name}-${raw.replace(/[^a-zA-Z0-9]/g, '')}`;
}

function SvgFrame({ viewBox, children, className, label, preserveAspectRatio = 'xMidYMid meet' }) {
  return (
    <svg
      viewBox={viewBox}
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-auto w-full select-none', className)}
      preserveAspectRatio={preserveAspectRatio}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
      focusable="false"
    >
      {label ? <title>{label}</title> : null}
      {children}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page 404                                                                  */
/* -------------------------------------------------------------------------- */

export function NotFoundIllustration({ className }) {
  const p = useSvgPrefix('nf');
  return (
    <SvgFrame viewBox="0 0 560 340" className={className} label="Illustration : un quartier introuvable">
      <defs>
        <linearGradient id={`${p}-sky`} x1="0" y1="0" x2="0" y2="340" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#DCEBFA" />
          <stop offset="0.62" stopColor="#F2F7FC" />
          <stop offset="1" stopColor="#FBF8F0" />
        </linearGradient>
        <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2C163" />
          <stop offset="1" stopColor="#C9A227" />
        </linearGradient>
        <linearGradient id={`${p}-navy`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#244268" />
          <stop offset="1" stopColor="#0F2A4A" />
        </linearGradient>
        <linearGradient id={`${p}-green`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#34D399" />
          <stop offset="1" stopColor="#10B981" />
        </linearGradient>
        <clipPath id={`${p}-clip`}>
          <rect width="560" height="340" rx="28" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${p}-clip)`}>
        <rect width="560" height="340" fill={`url(#${p}-sky)`} />
        {/* Soleil */}
        <circle cx="452" cy="78" r="46" fill="#F5EBC7" opacity="0.55" />
        <circle cx="452" cy="78" r="30" fill={`url(#${p}-gold)`} opacity="0.9" />
        {/* Nuages */}
        <g fill="#FFFFFF" opacity="0.92">
          <ellipse cx="112" cy="70" rx="42" ry="15" />
          <ellipse cx="142" cy="58" rx="30" ry="16" />
          <ellipse cx="82" cy="62" rx="24" ry="12" />
          <ellipse cx="322" cy="48" rx="34" ry="12" />
          <ellipse cx="350" cy="40" rx="24" ry="12" />
        </g>
        {/* Filigrane 404 */}
        <text
          x="280"
          y="214"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="700"
          fontSize="178"
          letterSpacing="6"
          fill="#0F2A4A"
          opacity="0.07"
        >
          404
        </text>
        {/* Collines */}
        <path d="M0 268c70-34 132-38 196-16 62 21 120 14 186-10 70-25 122-20 178 4v94H0Z" fill="#DCE9F5" />
        {/* Immeubles arrière-plan */}
        <g opacity="0.75">
          <rect x="36" y="158" width="66" height="122" rx="6" fill="#B6CBE0" />
          <rect x="48" y="172" width="12" height="12" rx="2" fill="#FFFFFF" opacity="0.7" />
          <rect x="68" y="172" width="12" height="12" rx="2" fill="#FFFFFF" opacity="0.7" />
          <rect x="48" y="194" width="12" height="12" rx="2" fill="#FFFFFF" opacity="0.7" />
          <rect x="68" y="194" width="12" height="12" rx="2" fill="#FFFFFF" opacity="0.7" />
          <rect x="468" y="140" width="70" height="140" rx="6" fill="#A9C1DA" />
          <rect x="482" y="156" width="12" height="12" rx="2" fill="#FFFFFF" opacity="0.7" />
          <rect x="504" y="156" width="12" height="12" rx="2" fill="#FFFFFF" opacity="0.7" />
          <rect x="482" y="180" width="12" height="12" rx="2" fill="#FFFFFF" opacity="0.7" />
          <rect x="504" y="180" width="12" height="12" rx="2" fill="#FFFFFF" opacity="0.7" />
        </g>
        {/* Immeuble bleu nuit à droite */}
        <rect x="388" y="128" width="76" height="152" rx="8" fill={`url(#${p}-navy)`} />
        <g fill="#E2C163">
          <rect x="400" y="144" width="12" height="14" rx="2" />
          <rect x="420" y="144" width="12" height="14" rx="2" />
          <rect x="440" y="144" width="12" height="14" rx="2" />
          <rect x="400" y="170" width="12" height="14" rx="2" opacity="0.75" />
          <rect x="420" y="170" width="12" height="14" rx="2" />
          <rect x="440" y="170" width="12" height="14" rx="2" opacity="0.75" />
          <rect x="400" y="196" width="12" height="14" rx="2" />
          <rect x="420" y="196" width="12" height="14" rx="2" opacity="0.5" />
          <rect x="440" y="196" width="12" height="14" rx="2" />
        </g>
        {/* Maison centrale */}
        <rect x="230" y="186" width="124" height="98" rx="6" fill="#FFFFFF" stroke="#C3D3E6" strokeWidth="2" />
        <path d="M214 190 292 136l78 54Z" fill={`url(#${p}-navy)`} />
        <rect x="334" y="142" width="14" height="36" rx="3" fill="#244268" />
        <rect x="278" y="230" width="28" height="54" rx="4" fill={`url(#${p}-green)`} />
        <circle cx="299" cy="258" r="2.4" fill="#FFFFFF" />
        <rect x="244" y="212" width="24" height="24" rx="4" fill="#F5EBC7" stroke="#C9A227" strokeWidth="2" />
        <path d="M256 212v24M244 224h24" stroke="#C9A227" strokeWidth="2" />
        <rect x="316" y="212" width="24" height="24" rx="4" fill="#F5EBC7" stroke="#C9A227" strokeWidth="2" />
        <path d="M328 212v24M316 224h24" stroke="#C9A227" strokeWidth="2" />
        {/* Sol */}
        <path d="M0 284c96-16 180-14 280 0 96 13 186 12 280-2v58H0Z" fill="#E7F0F8" />
        <path d="M0 302c120-10 244-8 560 4" stroke="#C9DAEB" strokeWidth="3" strokeLinecap="round" />
        {/* Arbres */}
        <g>
          <rect x="62" y="272" width="7" height="30" rx="3" fill="#836615" />
          <circle cx="65" cy="258" r="26" fill="#34D399" />
          <circle cx="48" cy="270" r="17" fill="#10B981" />
          <circle cx="83" cy="270" r="18" fill="#059669" />
        </g>
        <g>
          <rect x="498" y="270" width="7" height="32" rx="3" fill="#836615" />
          <circle cx="501" cy="252" r="25" fill="#34D399" />
          <circle cx="484" cy="266" r="16" fill="#10B981" />
          <circle cx="519" cy="264" r="18" fill="#059669" />
        </g>
        {/* Panneau Accueil */}
        <rect x="132" y="268" width="6" height="36" rx="3" fill="#64748B" />
        <rect x="94" y="240" width="96" height="32" rx="9" fill="#FFFFFF" stroke="#0F2A4A" strokeWidth="2" />
        <path d="M110 256h-8m0 0 4-4m-4 4 4 4" stroke="#10B981" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <text x="122" y="261" fontFamily="Inter, Arial, sans-serif" fontSize="13" fontWeight="700" fill="#0F2A4A">
          Accueil
        </text>
        {/* Chemin en pointillés */}
        <path
          d="M150 318c30-14 56-18 84-22 34-5 66-12 96-30"
          stroke="#C9A227"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="3 10"
        />
        {/* Étoiles */}
        <g stroke="#C9A227" strokeWidth="2.4" strokeLinecap="round">
          <path d="M196 86v12M190 92h12" />
          <path d="M372 96v8M368 100h8" />
        </g>
        <circle cx="344" cy="104" r="2.6" fill="#10B981" />
      </g>
    </SvgFrame>
  );
}

/* -------------------------------------------------------------------------- */
/*  Marketplace vide                                                          */
/* -------------------------------------------------------------------------- */

export function EmptyMarketplaceIllustration({ className }) {
  const p = useSvgPrefix('em');
  return (
    <SvgFrame viewBox="0 0 480 300" className={className}>
      <defs>
        <linearGradient id={`${p}-sky`} x1="0" y1="0" x2="0" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#DCEBFA" />
          <stop offset="1" stopColor="#F8FBFE" />
        </linearGradient>
        <linearGradient id={`${p}-navy`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#244268" />
          <stop offset="1" stopColor="#0F2A4A" />
        </linearGradient>
        <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2C163" />
          <stop offset="1" stopColor="#C9A227" />
        </linearGradient>
        <linearGradient id={`${p}-green`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34D399" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
        <clipPath id={`${p}-clip`}>
          <rect width="480" height="300" rx="26" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${p}-clip)`}>
        <rect width="480" height="300" fill={`url(#${p}-sky)`} />
        <circle cx="398" cy="62" r="34" fill="#F5EBC7" />
        <circle cx="398" cy="62" r="22" fill={`url(#${p}-gold)`} />
        <g fill="#FFFFFF" opacity="0.95">
          <ellipse cx="96" cy="58" rx="34" ry="12" />
          <ellipse cx="122" cy="48" rx="24" ry="13" />
          <ellipse cx="270" cy="44" rx="26" ry="9" />
          <ellipse cx="292" cy="38" rx="18" ry="9" />
        </g>
        {/* Sol */}
        <path d="M0 236c88-16 168-18 250-6 84 12 156 10 230-4v74H0Z" fill="#E3EEF7" />
        {/* Maison de gauche */}
        <rect x="62" y="140" width="118" height="98" rx="6" fill="#FFFFFF" stroke="#C3D3E6" strokeWidth="2" />
        <path d="M48 146 121 92l73 54Z" fill={`url(#${p}-navy)`} />
        <rect x="82" y="168" width="24" height="24" rx="4" fill="#F5EBC7" stroke="#C9A227" strokeWidth="2" />
        <path d="M94 168v24M82 180h24" stroke="#C9A227" strokeWidth="2" />
        <rect x="136" y="168" width="24" height="24" rx="4" fill="#F5EBC7" stroke="#C9A227" strokeWidth="2" />
        <path d="M148 168v24M136 180h24" stroke="#C9A227" strokeWidth="2" />
        <rect x="108" y="204" width="26" height="34" rx="4" fill={`url(#${p}-green)`} />
        <circle cx="128" cy="222" r="2.2" fill="#FFFFFF" />
        {/* Maison de droite */}
        <rect x="282" y="152" width="126" height="86" rx="6" fill="#FBF8F0" stroke="#E8DFC9" strokeWidth="2" />
        <path d="M268 158 345 104l77 54Z" fill={`url(#${p}-gold)`} />
        <rect x="302" y="176" width="26" height="24" rx="4" fill="#FFFFFF" stroke="#C3D3E6" strokeWidth="2" />
        <path d="M315 176v24M302 188h26" stroke="#C3D3E6" strokeWidth="2" />
        <rect x="362" y="176" width="26" height="24" rx="4" fill="#FFFFFF" stroke="#C3D3E6" strokeWidth="2" />
        <path d="M375 176v24M362 188h26" stroke="#C3D3E6" strokeWidth="2" />
        <rect x="328" y="208" width="26" height="30" rx="4" fill="#0F2A4A" />
        <circle cx="348" cy="224" r="2" fill="#E2C163" />
        {/* Arbre */}
        <rect x="222" y="196" width="7" height="42" rx="3" fill="#836615" />
        <circle cx="225" cy="182" r="27" fill="#34D399" />
        <circle cx="205" cy="194" r="16" fill="#10B981" />
        <circle cx="245" cy="194" r="18" fill="#059669" />
        {/* Loupe */}
        <circle cx="212" cy="112" r="34" fill="#FFFFFF" fillOpacity="0.55" stroke="#0F2A4A" strokeWidth="7" />
        <path d="m238 138 26 26" stroke="#C9A227" strokeWidth="9" strokeLinecap="round" />
        <path d="M196 112h32M212 96v32" stroke="#10B981" strokeWidth="4" strokeLinecap="round" />
        {/* Panneau « À venir » */}
        <rect x="404" y="228" width="6" height="42" rx="3" fill="#64748B" />
        <rect x="372" y="200" width="86" height="32" rx="10" fill={`url(#${p}-navy)`} />
        <text x="415" y="221" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontSize="13" fontWeight="700" fill="#FFFFFF">
          À venir
        </text>
        <path d="M40 262c6-14 16-14 22 0" stroke="#C3D3E6" strokeWidth="3" strokeLinecap="round" />
        <path d="M432 270c6-12 14-12 20 0" stroke="#C3D3E6" strokeWidth="3" strokeLinecap="round" />
      </g>
    </SvgFrame>
  );
}

/* -------------------------------------------------------------------------- */
/*  Portefeuille vide                                                         */
/* -------------------------------------------------------------------------- */

export function EmptyPortfolioIllustration({ className }) {
  const p = useSvgPrefix('ep');
  return (
    <SvgFrame viewBox="0 0 480 300" className={className}>
      <defs>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="480" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#EAF2FB" />
          <stop offset="1" stopColor="#ECFDF5" />
        </linearGradient>
        <linearGradient id={`${p}-navy`} x1="130" y1="110" x2="340" y2="250" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#244268" />
          <stop offset="1" stopColor="#0F2A4A" />
        </linearGradient>
        <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2C163" />
          <stop offset="1" stopColor="#C9A227" />
        </linearGradient>
        <linearGradient id={`${p}-green`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34D399" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
        <clipPath id={`${p}-clip`}>
          <rect width="480" height="300" rx="26" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${p}-clip)`}>
        <rect width="480" height="300" fill={`url(#${p}-bg)`} />
        {/* Trame de points */}
        <g fill="#0F2A4A" opacity="0.06">
          {Array.from({ length: 7 }).map((_, row) =>
            Array.from({ length: 11 }).map((__, col) => (
              <circle key={`${row}-${col}`} cx={30 + col * 42} cy={28 + row * 40} r="2.2" />
            )),
          )}
        </g>
        {/* Carte qui dépasse du portefeuille */}
        <g transform="rotate(-8 230 120)">
          <rect x="160" y="62" width="160" height="100" rx="14" fill="#FFFFFF" stroke="#C3D3E6" strokeWidth="2" />
          <rect x="176" y="78" width="44" height="8" rx="4" fill="#C3D3E6" />
          <rect x="176" y="94" width="68" height="8" rx="4" fill="#E2E8F0" />
          <path d="M178 138c16-4 24-22 40-18s22 12 36 2 18-18 34-20" stroke="#10B981" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="288" cy="102" r="5" fill="#C9A227" />
        </g>
        {/* Portefeuille */}
        <rect x="120" y="108" width="236" height="132" rx="24" fill={`url(#${p}-navy)`} />
        <rect x="120" y="108" width="236" height="132" rx="24" fill="none" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="2" />
        <path d="M124 140c40-14 86-20 128-20 44 0 78 6 104 18" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="2" fill="none" />
        <rect x="286" y="156" width="86" height="44" rx="14" fill="#1B3456" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="2" />
        <circle cx="318" cy="178" r="10" fill={`url(#${p}-gold)`} />
        <circle cx="318" cy="178" r="4" fill="#FBF7E8" />
        {/* Pièces */}
        <g>
          <circle cx="92" cy="228" r="27" fill={`url(#${p}-gold)`} />
          <circle cx="92" cy="228" r="20" fill="none" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2" />
          <text x="92" y="235" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="700" fontSize="20" fill="#FFFFFF">
            r
          </text>
        </g>
        <g>
          <circle cx="62" cy="262" r="19" fill="#D4AE3D" />
          <circle cx="62" cy="262" r="13" fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2" />
          <text x="62" y="267" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="700" fontSize="14" fill="#FFFFFF">
            r
          </text>
        </g>
        {/* Emplacement à compléter */}
        <g>
          <rect x="360" y="98" width="76" height="76" rx="20" fill="#FFFFFF" stroke="#10B981" strokeWidth="2.5" strokeDasharray="6 7" />
          <path d="M398 120v32M382 136h32" stroke="#10B981" strokeWidth="4" strokeLinecap="round" />
        </g>
        {/* Étoiles */}
        <g stroke="#C9A227" strokeWidth="2.4" strokeLinecap="round">
          <path d="M392 232v10M387 237h10" />
          <path d="M58 110v8M54 114h8" />
        </g>
        <circle cx="400" cy="256" r="4" fill="#34D399" />
        <circle cx="136" cy="72" r="4" fill="#C9A227" opacity="0.7" />
      </g>
    </SvgFrame>
  );
}

/* -------------------------------------------------------------------------- */
/*  Revenus vides                                                             */
/* -------------------------------------------------------------------------- */

export function EmptyIncomeIllustration({ className }) {
  const p = useSvgPrefix('ei');
  return (
    <SvgFrame viewBox="0 0 360 240" className={className}>
      <defs>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="360" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FBF7E8" />
          <stop offset="1" stopColor="#F1F7FB" />
        </linearGradient>
        <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2C163" />
          <stop offset="1" stopColor="#C9A227" />
        </linearGradient>
        <clipPath id={`${p}-clip`}>
          <rect width="360" height="240" rx="24" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${p}-clip)`}>
        <rect width="360" height="240" fill={`url(#${p}-bg)`} />
        <circle cx="288" cy="62" r="44" fill="#FFFFFF" opacity="0.55" />
        {/* Calendrier */}
        <rect x="116" y="46" width="142" height="132" rx="16" fill="#FFFFFF" stroke="#D9E2EC" strokeWidth="2" />
        <path d="M116 62c0-9 7-16 16-16h110c9 0 16 7 16 16v18H116Z" fill="#0F2A4A" />
        <rect x="144" y="36" width="8" height="22" rx="4" fill="#C9A227" />
        <rect x="222" y="36" width="8" height="22" rx="4" fill="#C9A227" />
        <text x="187" y="70" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontSize="12" fontWeight="700" fill="#FFFFFF" letterSpacing="0.5">
          Loyers
        </text>
        {Array.from({ length: 12 }).map((_, index) => {
          const col = index % 4;
          const row = Math.floor(index / 4);
          const isActive = index === 9;
          return (
            <rect
              key={index}
              x={134 + col * 28}
              y={94 + row * 24}
              width="18"
              height="14"
              rx="4"
              fill={isActive ? '#10B981' : '#E5EDF5'}
            />
          );
        })}
        {/* Pile de pièces */}
        <ellipse cx="92" cy="196" rx="42" ry="10" fill="#0F2A4A" opacity="0.08" />
        <rect x="62" y="160" width="60" height="16" rx="8" fill="#B8901F" />
        <rect x="62" y="146" width="60" height="16" rx="8" fill="#D4AE3D" />
        <rect x="62" y="132" width="60" height="16" rx="8" fill={`url(#${p}-gold)`} />
        <ellipse cx="92" cy="132" rx="30" ry="9" fill="#F5EBC7" />
        <ellipse cx="92" cy="132" rx="18" ry="5.5" fill="none" stroke="#C9A227" strokeWidth="2" />
        {/* Pousse */}
        <rect x="268" y="168" width="44" height="34" rx="8" fill="#0F2A4A" />
        <rect x="260" y="160" width="60" height="12" rx="6" fill="#244268" />
        <path d="M290 160c0-22 8-32 22-38-2 20-8 32-22 38Z" fill="#10B981" />
        <path d="M290 160c-2-16-10-24-22-28 2 14 8 24 22 28Z" fill="#34D399" />
        <circle cx="300" cy="104" r="5" fill="#C9A227" opacity="0.8" />
        <circle cx="60" cy="82" r="4" fill="#34D399" opacity="0.8" />
      </g>
    </SvgFrame>
  );
}

/* -------------------------------------------------------------------------- */
/*  Wallet non installé / erreur                                              */
/* -------------------------------------------------------------------------- */

export function WalletErrorIllustration({ className }) {
  const p = useSvgPrefix('we');
  return (
    <SvgFrame viewBox="0 0 420 270" className={className}>
      <defs>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="420" y2="270" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FBF7E8" />
          <stop offset="1" stopColor="#F3F7FB" />
        </linearGradient>
        <linearGradient id={`${p}-navy`} x1="88" y1="90" x2="288" y2="220" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#244268" />
          <stop offset="1" stopColor="#0F2A4A" />
        </linearGradient>
        <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2C163" />
          <stop offset="1" stopColor="#C9A227" />
        </linearGradient>
        <clipPath id={`${p}-clip`}>
          <rect width="420" height="270" rx="24" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${p}-clip)`}>
        <rect width="420" height="270" fill={`url(#${p}-bg)`} />
        <g fill="#0F2A4A" opacity="0.05">
          {Array.from({ length: 6 }).map((_, row) =>
            Array.from({ length: 10 }).map((__, col) => (
              <circle key={`${row}-${col}`} cx={24 + col * 42} cy={26 + row * 42} r="2" />
            )),
          )}
        </g>
        <ellipse cx="192" cy="230" rx="118" ry="16" fill="#0F2A4A" opacity="0.08" />
        {/* Wallet */}
        <rect x="88" y="92" width="192" height="124" rx="24" fill={`url(#${p}-navy)`} />
        <path d="M92 124c32-12 68-18 104-18 36 0 62 6 82 16" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="2" fill="none" />
        <rect x="228" y="134" width="72" height="40" rx="13" fill="#1B3456" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="2" />
        <circle cx="256" cy="154" r="9" fill={`url(#${p}-gold)`} />
        <rect x="112" y="114" width="56" height="10" rx="5" fill="#FFFFFF" opacity="0.25" />
        <rect x="112" y="132" width="34" height="8" rx="4" fill="#FFFFFF" opacity="0.14" />
        {/* Câble débranché */}
        <path d="M280 166c30 0 34 30 62 30 18 0 28-8 34-20" stroke="#0F2A4A" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M372 184c-8 10-18 16-30 18" stroke="#F59E0B" strokeWidth="6" strokeLinecap="round" strokeDasharray="2 10" fill="none" />
        <g transform="rotate(24 366 140)">
          <rect x="346" y="128" width="36" height="24" rx="8" fill="#244268" />
          <path d="M382 134h13M382 146h13" stroke="#C9A227" strokeWidth="6" strokeLinecap="round" />
        </g>
        {/* Badge d'alerte */}
        <circle cx="322" cy="72" r="30" fill="#FEF3C7" />
        <circle cx="322" cy="72" r="22" fill="#F59E0B" />
        <path d="M322 60v15" stroke="#0F2A4A" strokeWidth="5" strokeLinecap="round" />
        <circle cx="322" cy="83" r="3" fill="#0F2A4A" />
        <g stroke="#C9A227" strokeWidth="2.6" strokeLinecap="round">
          <path d="M292 40l-8-8M352 40l8-8M322 30V18" />
        </g>
        {/* Petits plus */}
        <g stroke="#10B981" strokeWidth="2.6" strokeLinecap="round">
          <path d="M62 76v10M57 81h10" />
        </g>
        <circle cx="78" cy="60" r="3.5" fill="#C9A227" />
      </g>
    </SvgFrame>
  );
}

/* -------------------------------------------------------------------------- */
/*  Invitation à connecter le wallet                                          */
/* -------------------------------------------------------------------------- */

export function WalletConnectIllustration({ className }) {
  const p = useSvgPrefix('wc');
  return (
    <SvgFrame viewBox="0 0 420 270" className={className}>
      <defs>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="420" y2="270" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#EAF2FB" />
          <stop offset="1" stopColor="#ECFDF5" />
        </linearGradient>
        <linearGradient id={`${p}-navy`} x1="70" y1="96" x2="250" y2="226" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#244268" />
          <stop offset="1" stopColor="#0F2A4A" />
        </linearGradient>
        <linearGradient id={`${p}-green`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34D399" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2C163" />
          <stop offset="1" stopColor="#C9A227" />
        </linearGradient>
        <clipPath id={`${p}-clip`}>
          <rect width="420" height="270" rx="24" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${p}-clip)`}>
        <rect width="420" height="270" fill={`url(#${p}-bg)`} />
        <circle cx="338" cy="66" r="52" fill="#FFFFFF" opacity="0.5" />
        <circle cx="72" cy="214" r="40" fill="#FFFFFF" opacity="0.45" />
        <ellipse cx="200" cy="232" rx="130" ry="15" fill="#0F2A4A" opacity="0.08" />
        {/* Bouclier */}
        <path d="M292 58c22 8 42 10 54 10v40c0 34-22 60-54 74-32-14-54-40-54-74V68c12 0 32-2 54-10Z" fill="#FFFFFF" stroke="#0F2A4A" strokeWidth="3" />
        <path d="m272 120 14 14 28-30" stroke="#10B981" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {/* Wallet */}
        <rect x="64" y="94" width="188" height="122" rx="24" fill={`url(#${p}-navy)`} />
        <path d="M68 126c32-12 66-18 102-18 35 0 62 6 82 16" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="2" fill="none" />
        <rect x="200" y="136" width="72" height="40" rx="13" fill="#1B3456" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="2" />
        <circle cx="230" cy="156" r="9" fill={`url(#${p}-gold)`} />
        <rect x="88" y="116" width="54" height="10" rx="5" fill="#FFFFFF" opacity="0.25" />
        <rect x="88" y="134" width="32" height="8" rx="4" fill="#FFFFFF" opacity="0.14" />
        {/* Lien vers le bouton Connecter */}
        <path d="M262 156c22 0 28-10 44-10" stroke="#10B981" strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" />
        <g>
          <rect x="296" y="170" width="98" height="42" rx="21" fill={`url(#${p}-green)`} />
          <circle cx="322" cy="191" r="10" fill="#FFFFFF" fillOpacity="0.25" />
          <path d="M318 191h8m-3-3 3 3-3 3" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="364" y="196" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontSize="13" fontWeight="700" fill="#FFFFFF">
            Connecter
          </text>
        </g>
        <g stroke="#C9A227" strokeWidth="2.4" strokeLinecap="round">
          <path d="M44 70v10M39 75h10" />
          <path d="M356 134v8M352 138h8" />
        </g>
        <circle cx="382" cy="214" r="5" fill="#34D399" opacity="0.8" />
      </g>
    </SvgFrame>
  );
}

/* -------------------------------------------------------------------------- */
/*  Accès refusé (non administrateur)                                         */
/* -------------------------------------------------------------------------- */

export function AccessDeniedIllustration({ className }) {
  const p = useSvgPrefix('ad');
  return (
    <SvgFrame viewBox="0 0 420 250" className={className}>
      <defs>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="420" y2="250" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FBF7E8" />
          <stop offset="1" stopColor="#F5F8FC" />
        </linearGradient>
        <linearGradient id={`${p}-navy`} x1="140" y1="40" x2="280" y2="210" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#244268" />
          <stop offset="1" stopColor="#0F2A4A" />
        </linearGradient>
        <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2C163" />
          <stop offset="1" stopColor="#C9A227" />
        </linearGradient>
        <clipPath id={`${p}-clip`}>
          <rect width="420" height="250" rx="24" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${p}-clip)`}>
        <rect width="420" height="250" fill={`url(#${p}-bg)`} />
        <circle cx="210" cy="124" r="96" fill="#0F2A4A" opacity="0.04" />
        {/* Colonnes bâtiment */}
        <g fill="#C9D9EA">
          <rect x="132" y="92" width="16" height="92" rx="4" />
          <rect x="164" y="74" width="16" height="110" rx="4" />
          <rect x="240" y="74" width="16" height="110" rx="4" />
          <rect x="272" y="92" width="16" height="92" rx="4" />
          <rect x="120" y="184" width="180" height="14" rx="5" fill="#A9C1DA" />
          <path d="M120 84 210 44l90 40Z" fill="#B6CBE0" />
        </g>
        {/* Bouclier */}
        <path d="M210 64c26 10 50 12 66 12v60c0 40-26 70-66 86-40-16-66-46-66-86V76c16 0 40-2 66-12Z" fill={`url(#${p}-navy)`} />
        <path d="M210 64c26 10 50 12 66 12v60c0 40-26 70-66 86-40-16-66-46-66-86V76c16 0 40-2 66-12Z" fill="none" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="2" />
        {/* Cadenas */}
        <path d="M192 128v-12c0-10 8-18 18-18s18 8 18 18v12" stroke={`url(#${p}-gold)`} strokeWidth="8" strokeLinecap="round" fill="none" />
        <rect x="182" y="126" width="56" height="46" rx="12" fill={`url(#${p}-gold)`} />
        <circle cx="210" cy="145" r="6" fill="#0F2A4A" />
        <path d="M210 149v10" stroke="#0F2A4A" strokeWidth="4" strokeLinecap="round" />
        <g stroke="#C9A227" strokeWidth="2.4" strokeLinecap="round">
          <path d="M74 66v10M69 71h10" />
          <path d="M344 100v8M340 104h8" />
        </g>
        <circle cx="348" cy="180" r="5" fill="#10B981" opacity="0.8" />
        <circle cx="70" cy="168" r="4" fill="#C9A227" opacity="0.7" />
      </g>
    </SvgFrame>
  );
}

/* -------------------------------------------------------------------------- */
/*  Étapes « Comment ça marche »                                              */
/* -------------------------------------------------------------------------- */

export function StepConnectIllustration({ className }) {
  const p = useSvgPrefix('s1');
  return (
    <SvgFrame viewBox="0 0 240 150" className={className}>
      <defs>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="240" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#EAF2FB" />
          <stop offset="1" stopColor="#E3F5EE" />
        </linearGradient>
        <linearGradient id={`${p}-navy`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#244268" />
          <stop offset="1" stopColor="#0F2A4A" />
        </linearGradient>
        <clipPath id={`${p}-clip`}>
          <rect width="240" height="150" rx="18" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${p}-clip)`}>
        <rect width="240" height="150" fill={`url(#${p}-bg)`} />
        <circle cx="204" cy="34" r="26" fill="#FFFFFF" opacity="0.6" />
        {/* Fenêtre navigateur */}
        <rect x="34" y="26" width="150" height="94" rx="12" fill="#FFFFFF" stroke="#C3D3E6" strokeWidth="2" />
        <path d="M34 52h150" stroke="#E2E8F0" strokeWidth="2" />
        <circle cx="48" cy="39" r="3.5" fill="#F87171" />
        <circle cx="60" cy="39" r="3.5" fill="#FBBF24" />
        <circle cx="72" cy="39" r="3.5" fill="#34D399" />
        <rect x="94" y="34" width="76" height="10" rx="5" fill="#EEF2F7" />
        <rect x="50" y="68" width="62" height="9" rx="4.5" fill="#C3D3E6" />
        <rect x="50" y="84" width="44" height="7" rx="3.5" fill="#E2E8F0" />
        <rect x="50" y="100" width="34" height="10" rx="5" fill="#D1FAE5" />
        {/* Wallet qui se connecte */}
        <rect x="128" y="74" width="88" height="56" rx="14" fill={`url(#${p}-navy)`} />
        <rect x="186" y="92" width="36" height="20" rx="8" fill="#1B3456" />
        <circle cx="200" cy="102" r="4.5" fill="#E2C163" />
        <rect x="140" y="88" width="26" height="6" rx="3" fill="#FFFFFF" opacity="0.3" />
        {/* Badge lien */}
        <circle cx="132" cy="66" r="17" fill="#10B981" stroke="#E3F5EE" strokeWidth="4" />
        <path d="M126 66h12m-5-5 5 5-5 5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <g stroke="#C9A227" strokeWidth="2.2" strokeLinecap="round">
          <path d="M204 18v8M200 22h8" />
        </g>
        <circle cx="26" cy="106" r="4" fill="#C9A227" opacity="0.8" />
      </g>
    </SvgFrame>
  );
}

export function StepChooseIllustration({ className }) {
  const p = useSvgPrefix('s2');
  return (
    <SvgFrame viewBox="0 0 240 150" className={className}>
      <defs>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="240" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FBF7E8" />
          <stop offset="1" stopColor="#EEF5FB" />
        </linearGradient>
        <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2C163" />
          <stop offset="1" stopColor="#C9A227" />
        </linearGradient>
        <clipPath id={`${p}-clip`}>
          <rect width="240" height="150" rx="18" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${p}-clip)`}>
        <rect width="240" height="150" fill={`url(#${p}-bg)`} />
        {/* Carte pliée */}
        <path d="M30 52 84 38l64 16 62-18v74l-62 18-64-16-54 16Z" fill="#FFFFFF" stroke="#D9E2EC" strokeWidth="2" />
        <path d="M84 38v74M148 54v74" stroke="#E2E8F0" strokeWidth="2" />
        <path d="M42 98c14-10 22-28 38-24s18 18 32 12" stroke="#C9A227" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" fill="none" />
        <rect x="106" y="76" width="20" height="22" rx="4" fill="#D1FAE5" />
        <rect x="112" y="84" width="8" height="14" rx="2" fill="#10B981" />
        <rect x="164" y="70" width="22" height="26" rx="4" fill="#DBEAFE" />
        <rect x="171" y="78" width="8" height="18" rx="2" fill="#3F6B9A" />
        {/* Épingle */}
        <path d="M118 24c-18 0-32 14-32 32 0 23 32 50 32 50s32-27 32-50c0-18-14-32-32-32Z" fill="#0F2A4A" transform="translate(0 -8)" />
        <circle cx="118" cy="48" r="11" fill={`url(#${p}-gold)`} />
        <circle cx="118" cy="48" r="4.5" fill="#FFFFFF" />
        <ellipse cx="118" cy="128" rx="24" ry="5" fill="#0F2A4A" opacity="0.12" />
        <g stroke="#10B981" strokeWidth="2.2" strokeLinecap="round">
          <path d="M206 30v8M202 34h8" />
        </g>
        <circle cx="30" cy="36" r="4" fill="#C9A227" opacity="0.8" />
      </g>
    </SvgFrame>
  );
}

export function StepBuyIllustration({ className }) {
  const p = useSvgPrefix('s3');
  return (
    <SvgFrame viewBox="0 0 240 150" className={className}>
      <defs>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="240" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#E9F7F1" />
          <stop offset="1" stopColor="#EDF3FA" />
        </linearGradient>
        <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2C163" />
          <stop offset="1" stopColor="#C9A227" />
        </linearGradient>
        <linearGradient id={`${p}-green`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34D399" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
        <clipPath id={`${p}-clip`}>
          <rect width="240" height="150" rx="18" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${p}-clip)`}>
        <rect width="240" height="150" fill={`url(#${p}-bg)`} />
        <circle cx="204" cy="34" r="28" fill="#FFFFFF" opacity="0.55" />
        {/* Donut de parts */}
        <circle cx="84" cy="78" r="42" fill="none" stroke="#DCE7F2" strokeWidth="20" />
        <circle cx="84" cy="78" r="42" fill="none" stroke="#0F2A4A" strokeWidth="20" strokeDasharray="118 264" transform="rotate(-90 84 78)" strokeLinecap="butt" />
        <circle cx="84" cy="78" r="42" fill="none" stroke="#10B981" strokeWidth="20" strokeDasharray="70 264" strokeDashoffset="-122" transform="rotate(-90 84 78)" />
        <circle cx="84" cy="78" r="42" fill="none" stroke="#C9A227" strokeWidth="20" strokeDasharray="58 264" strokeDashoffset="-196" transform="rotate(-90 84 78)" />
        {/* Pièce token */}
        <circle cx="176" cy="72" r="28" fill={`url(#${p}-gold)`} stroke="#FBEFC9" strokeWidth="4" />
        <circle cx="176" cy="72" r="19" fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2" />
        <text x="176" y="80" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="700" fontSize="24" fill="#FFFFFF">
          r
        </text>
        {/* Badge plus */}
        <circle cx="142" cy="104" r="16" fill={`url(#${p}-green)`} stroke="#E9F7F1" strokeWidth="4" />
        <path d="M142 97v14M135 104h14" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        <g stroke="#C9A227" strokeWidth="2.2" strokeLinecap="round">
          <path d="M206 112v8M202 116h8" />
          <path d="M28 34v8M24 38h8" />
        </g>
      </g>
    </SvgFrame>
  );
}

export function StepRentIllustration({ className }) {
  const p = useSvgPrefix('s4');
  return (
    <SvgFrame viewBox="0 0 240 150" className={className}>
      <defs>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="240" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#EEF5FB" />
          <stop offset="1" stopColor="#FBF7E8" />
        </linearGradient>
        <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2C163" />
          <stop offset="1" stopColor="#C9A227" />
        </linearGradient>
        <clipPath id={`${p}-clip`}>
          <rect width="240" height="150" rx="18" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${p}-clip)`}>
        <rect width="240" height="150" fill={`url(#${p}-bg)`} />
        <circle cx="40" cy="38" r="26" fill="#FFFFFF" opacity="0.6" />
        {/* Calendrier */}
        <rect x="34" y="34" width="104" height="92" rx="12" fill="#FFFFFF" stroke="#D9E2EC" strokeWidth="2" />
        <path d="M34 46c0-7 5-12 12-12h80c7 0 12 5 12 12v12H34Z" fill="#0F2A4A" />
        <rect x="54" y="26" width="6" height="16" rx="3" fill="#C9A227" />
        <rect x="112" y="26" width="6" height="16" rx="3" fill="#C9A227" />
        {Array.from({ length: 9 }).map((_, index) => {
          const col = index % 3;
          const row = Math.floor(index / 3);
          return (
            <rect
              key={index}
              x={50 + col * 24}
              y={72 + row * 16}
              width="16"
              height="10"
              rx="3"
              fill={index === 4 ? '#10B981' : '#E5EDF5'}
            />
          );
        })}
        {/* Pièces qui tombent dans le wallet */}
        <g>
          <circle cx="176" cy="54" r="20" fill={`url(#${p}-gold)`} stroke="#FBF7E8" strokeWidth="3" />
          <text x="176" y="60" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="700" fontSize="17" fill="#FFFFFF">
            r
          </text>
        </g>
        <g>
          <circle cx="204" cy="86" r="15" fill="#D4AE3D" stroke="#FBF7E8" strokeWidth="3" />
          <text x="204" y="91" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="700" fontSize="13" fill="#FFFFFF">
            r
          </text>
        </g>
        <path d="M176 80v8M204 106v6" stroke="#C9A227" strokeWidth="2.4" strokeDasharray="2 5" strokeLinecap="round" />
        <rect x="150" y="110" width="66" height="36" rx="11" fill="#0F2A4A" />
        <rect x="196" y="121" width="24" height="14" rx="6" fill="#1B3456" />
        <circle cx="206" cy="128" r="3.5" fill="#E2C163" />
        <path d="M164 120h20M164 128h12" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="4" strokeLinecap="round" />
        <g stroke="#10B981" strokeWidth="2.2" strokeLinecap="round">
          <path d="M146 28v8M142 32h8" />
        </g>
      </g>
    </SvgFrame>
  );
}

/* -------------------------------------------------------------------------- */
/*  Carte de localisation statique                                            */
/* -------------------------------------------------------------------------- */

export function LocationMapIllustration({ className, label = 'Carte de localisation du quartier' }) {
  const p = useSvgPrefix('map');
  return (
    <SvgFrame
      viewBox="0 0 600 300"
      className={className}
      preserveAspectRatio="xMidYMid slice"
      label={label}
    >
      <defs>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="600" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#EDF3F9" />
          <stop offset="1" stopColor="#E4EEF6" />
        </linearGradient>
        <linearGradient id={`${p}-water`} x1="0" y1="0" x2="600" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#BFD9F2" />
          <stop offset="1" stopColor="#9FC6EA" />
        </linearGradient>
        <radialGradient id={`${p}-pulse`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#10B981" stopOpacity="0.45" />
          <stop offset="1" stopColor="#10B981" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${p}-clip`}>
          <rect width="600" height="300" rx="20" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${p}-clip)`}>
        <rect width="600" height="300" fill={`url(#${p}-bg)`} />

        {/* Îlots urbains */}
        <g fill="#DDE8F2">
          <rect x="26" y="24" width="120" height="70" rx="10" />
          <rect x="164" y="24" width="96" height="70" rx="10" />
          <rect x="430" y="18" width="140" height="66" rx="10" />
          <rect x="26" y="122" width="112" height="76" rx="10" />
          <rect x="430" y="108" width="80" height="90" rx="10" />
          <rect x="528" y="108" width="52" height="90" rx="10" />
          <rect x="163" y="228" width="120" height="60" rx="10" />
          <rect x="302" y="218" width="100" height="70" rx="10" />
          <rect x="470" y="222" width="110" height="66" rx="10" />
        </g>
        {/* Bâtiments (petits volumes) */}
        <g fill="#C9D9EA">
          <rect x="40" y="38" width="30" height="20" rx="4" />
          <rect x="78" y="46" width="22" height="34" rx="4" />
          <rect x="108" y="36" width="26" height="24" rx="4" />
          <rect x="180" y="40" width="26" height="18" rx="4" />
          <rect x="214" y="44" width="32" height="32" rx="4" />
          <rect x="446" y="34" width="34" height="22" rx="4" />
          <rect x="492" y="30" width="24" height="34" rx="4" />
          <rect x="526" y="40" width="30" height="24" rx="4" />
          <rect x="42" y="138" width="28" height="24" rx="4" />
          <rect x="80" y="146" width="40" height="34" rx="4" />
          <rect x="446" y="124" width="24" height="30" rx="4" />
          <rect x="480" y="132" width="18" height="46" rx="4" />
          <rect x="178" y="244" width="36" height="22" rx="4" />
          <rect x="226" y="238" width="40" height="32" rx="4" />
          <rect x="316" y="232" width="30" height="28" rx="4" />
          <rect x="356" y="238" width="32" height="36" rx="4" />
          <rect x="486" y="236" width="34" height="26" rx="4" />
          <rect x="534" y="242" width="30" height="30" rx="4" />
        </g>
        {/* Parc */}
        <path d="M300 62c30-24 76-22 100 2 22 22 18 56-10 74-32 20-78 16-98-10-18-24-12-48 8-66Z" fill="#C9E9D9" />
        <g fill="#8FD6B6">
          <circle cx="336" cy="92" r="12" />
          <circle cx="364" cy="82" r="9" />
          <circle cx="376" cy="104" r="13" />
          <circle cx="334" cy="118" r="9" />
        </g>
        {/* Rivière */}
        <path
          d="M-20 268c70-10 104-52 170-50 58 2 82 30 144 22 60-8 104-44 164-38 56 6 90 34 162 22v80H-20Z"
          fill={`url(#${p}-water)`}
          opacity="0.9"
        />
        <path d="M-20 262c70-10 104-52 170-50 58 2 82 30 144 22 60-8 104-44 164-38 56 6 90 34 162 22" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2" fill="none" />

        {/* Réseau routier */}
        <g strokeLinecap="round" fill="none">
          <path d="M-10 106 610 100" stroke="#CBD8E5" strokeWidth="18" />
          <path d="M-10 106 610 100" stroke="#FFFFFF" strokeWidth="13" />
          <path d="M152 -10 156 310" stroke="#CBD8E5" strokeWidth="16" />
          <path d="M152 -10 156 310" stroke="#FFFFFF" strokeWidth="11" />
          <path d="M418 -10 414 310" stroke="#CBD8E5" strokeWidth="16" />
          <path d="M418 -10 414 310" stroke="#FFFFFF" strokeWidth="11" />
          <path d="M-10 208 610 202" stroke="#CBD8E5" strokeWidth="14" />
          <path d="M-10 208 610 202" stroke="#FFFFFF" strokeWidth="9" />
          <path d="M296 100 420 28" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M154 204 300 278" stroke="#FFFFFF" strokeWidth="6" />
          {/* Avenue principale dorée */}
          <path d="M418 100 604 42" stroke="#F1E3B8" strokeWidth="9" />
          <path d="M416 206 610 156" stroke="#F1E3B8" strokeWidth="8" />
        </g>
        {/* Passages piétons */}
        <g stroke="#C9D6E3" strokeWidth="2">
          <path d="M144 92h16M144 98h16M144 104h16M144 110h16M144 116h16" />
          <path d="M408 92h16M408 98h16M408 104h16M408 110h16M408 116h16" />
        </g>

        {/* Zone mise en avant */}
        <rect x="236" y="112" width="70" height="58" rx="10" fill="#10B981" fillOpacity="0.16" stroke="#10B981" strokeWidth="2" strokeDasharray="5 5" />
        <circle cx="271" cy="141" r="66" fill={`url(#${p}-pulse)`} />
        <circle cx="271" cy="141" r="26" fill="#10B981" fillOpacity="0.18" />
        {/* Épingle */}
        <g>
          <path d="M271 106c-15 0-27 12-27 27 0 20 27 43 27 43s27-23 27-43c0-15-12-27-27-27Z" fill="#0F2A4A" />
          <circle cx="271" cy="133" r="10" fill="#FFFFFF" />
          <circle cx="271" cy="133" r="5" fill="#10B981" />
        </g>
        <ellipse cx="271" cy="180" rx="18" ry="4" fill="#0F2A4A" opacity="0.18" />

        {/* Rose des vents */}
        <g transform="translate(560 44)">
          <circle r="20" fill="#FFFFFF" fillOpacity="0.92" stroke="#D5E0EB" />
          <path d="M0-12 4 2H-4Z" fill="#0F2A4A" />
          <path d="M0 12 4-2H-4Z" fill="#C9A227" />
          <text x="0" y="-23" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontSize="9" fontWeight="700" fill="#64748B">
            N
          </text>
        </g>
      </g>
    </SvgFrame>
  );
}

export default {
  NotFoundIllustration,
  EmptyMarketplaceIllustration,
  EmptyPortfolioIllustration,
  EmptyIncomeIllustration,
  WalletErrorIllustration,
  WalletConnectIllustration,
  AccessDeniedIllustration,
  StepConnectIllustration,
  StepChooseIllustration,
  StepBuyIllustration,
  StepRentIllustration,
  LocationMapIllustration,
};
