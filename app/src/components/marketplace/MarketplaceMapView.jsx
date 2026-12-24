import { useMemo } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { formatEthAmount, formatPercent, ratioPercent } from '@/services';
import { cn } from '@/lib/cn.js';
import { Badge } from '@/components/ui/Badge.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { ProgressBar } from '@/components/ui/ProgressBar.jsx';
import { SafeImage } from '@/components/ui/SafeImage.jsx';

/** Positions stables des épingles (déterminées par l'identifiant du bien). */
const PIN_POSITIONS = [
  { x: 22, y: 38 },
  { x: 47, y: 24 },
  { x: 68, y: 50 },
  { x: 33, y: 66 },
  { x: 57, y: 74 },
  { x: 82, y: 32 },
  { x: 14, y: 72 },
  { x: 75, y: 76 },
];

const positionOf = (propertyId, index) => {
  const numeric = Number(propertyId);
  const slot = Number.isFinite(numeric) ? (numeric - 1 + PIN_POSITIONS.length) % PIN_POSITIONS.length : index % PIN_POSITIONS.length;
  return PIN_POSITIONS[slot];
};

/**
 * Vue « Carte » de la marketplace : plan illustratif avec épingles cliquables
 * (aucune géolocalisation réelle) et aperçu du bien sélectionné.
 */
export function MarketplaceMapView({ properties = [], selectedId, onSelect, className }) {
  const selected = useMemo(
    () => properties.find((property) => property.propertyId === selectedId) || properties[0] || null,
    [properties, selectedId],
  );

  return (
    <div className={cn('grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]', className)}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-line/60 bg-[#E9F1EC] shadow-soft dark:bg-navy-900 sm:aspect-[16/9]">
        <svg
          viewBox="0 0 1000 560"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <rect width="1000" height="560" fill="currentColor" className="text-[#E9F1EC] dark:text-navy-900" />
          <circle cx="140" cy="120" r="150" fill="#D6E9D8" opacity="0.8" className="dark:opacity-20" />
          <circle cx="860" cy="440" r="190" fill="#DCE9F5" opacity="0.9" className="dark:opacity-20" />
          <path d="M-40 470 Q 240 380 430 450 T 1040 360" fill="none" stroke="#BFD7EC" strokeWidth="46" strokeLinecap="round" className="dark:opacity-30" />
          <path d="M120 -40 L 260 580" fill="none" stroke="#FFFFFF" strokeWidth="20" className="dark:opacity-20" />
          <path d="M-20 180 L 1020 120" fill="none" stroke="#FFFFFF" strokeWidth="16" className="dark:opacity-20" />
          <path d="M520 -20 L 610 580" fill="none" stroke="#FFFFFF" strokeWidth="22" className="dark:opacity-20" />
          <path d="M-20 320 L 1020 280" fill="none" stroke="#FFFFFF" strokeWidth="12" className="dark:opacity-20" />
          <path d="M760 20 L 830 560" fill="none" stroke="#FFFFFF" strokeWidth="14" className="dark:opacity-20" />
          <rect x="300" y="330" width="120" height="80" rx="10" fill="#DDEBDD" className="dark:opacity-20" />
          <rect x="690" y="150" width="90" height="70" rx="10" fill="#E6E2CF" className="dark:opacity-20" />
        </svg>

        {properties.map((property, index) => {
          const position = positionOf(property.propertyId, index);
          const active = selected?.propertyId === property.propertyId;
          return (
            <button
              key={property.propertyId}
              type="button"
              onClick={() => onSelect?.(property.propertyId)}
              aria-pressed={active}
              aria-label={`${property.title} sur la carte`}
              style={{ left: `${position.x}%`, top: `${position.y}%` }}
              className={cn(
                'absolute z-10 -translate-x-1/2 -translate-y-full rounded-full px-2.5 py-1.5 text-xs font-bold shadow-card transition-all duration-200 ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald',
                active
                  ? 'scale-110 bg-brand-emerald-600 text-white'
                  : 'bg-white/95 text-navy-900 hover:scale-105 hover:bg-white dark:bg-navy-950/90 dark:text-white',
              )}
            >
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {Number(property.pricePerToken) > 0 ? (
                  <span className="amount">{formatEthAmount(property.pricePerToken, { maximumSignificantDigits: 2 })}</span>
                ) : null}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px]',
                  active ? 'bg-brand-emerald-600' : 'bg-white/95 dark:bg-navy-950/90',
                )}
              />
            </button>
          );
        })}

        <div className="absolute bottom-3 left-3 rounded-full bg-white/85 px-3 py-1 text-2xs font-medium text-navy-800 shadow-xs backdrop-blur-sm dark:bg-navy-950/80 dark:text-navy-100">
          Carte illustrative · {properties.length} bien{properties.length > 1 ? 's' : ''}
        </div>
      </div>

      <aside className="rounded-3xl border border-line/60 bg-raised p-4 shadow-soft" aria-label="Bien sélectionné sur la carte">
        {selected ? (
          <>
            <SafeImage
              src={selected.imageUrl}
              alt={`Photo du bien ${selected.title}`}
              className="aspect-[16/9] w-full rounded-2xl"
            />
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {selected.propertyType ? <Badge variant="navy" size="sm">{selected.propertyType}</Badge> : null}
              {selected.expectedYieldPercent ? (
                <Badge variant="gold" size="sm">Rendement {formatPercent(selected.expectedYieldPercent)}</Badge>
              ) : null}
            </div>
            <h3 className="mt-2 font-display text-lg font-bold leading-snug text-ink">{selected.title}</h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {selected.location}
            </p>
            <div className="mt-3 flex items-end justify-between gap-2">
              <div>
                <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">Prix par part</p>
                <span className="font-display text-xl font-bold text-ink">{formatEthAmount(selected.pricePerToken)}</span>
              </div>
              <span className="amount text-xs font-medium text-ink-muted">
                {formatPercent(ratioPercent(selected.soldTokens, selected.totalTokens), 0)} financé
              </span>
            </div>
            <ProgressBar
              className="mt-2"
              value={ratioPercent(selected.soldTokens, selected.totalTokens)}
              size="sm"
              label="Financement du bien"
            />
            <Button to={`/properties/${selected.propertyId}`} size="sm" fullWidth rightIcon={ArrowRight} className="mt-4">
              Voir le bien
            </Button>
          </>
        ) : (
          <p className="py-10 text-center text-sm text-ink-muted">Aucun bien à afficher sur la carte.</p>
        )}
      </aside>
    </div>
  );
}

export default MarketplaceMapView;
