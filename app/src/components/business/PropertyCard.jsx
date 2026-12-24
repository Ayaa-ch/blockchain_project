import { Link } from 'react-router-dom';
import { ArrowRight, Check, GitCompareArrows, MapPin, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/Badge.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { SafeImage } from '@/components/ui/SafeImage.jsx';
import { cn } from '@/lib/cn.js';
import { formatEthAmount, formatNumber, formatPercent, ratioPercent } from '@/services/index.js';

const RING_RADIUS = 17;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/** Statut de financement affiché en pastille sur la photo. */
function getFundingStatus(percent) {
  if (percent >= 100) return { label: 'Complet', variant: 'neutral' };
  if (percent >= 90) return { label: 'Bientôt complet', variant: 'warning' };
  if (percent <= 36) return { label: 'Nouveau', variant: 'emerald' };
  return { label: 'En financement', variant: 'navy' };
}

/** Anneau de progression du financement, posé sur la photo. */
function FundingRing({ percent }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <span
      className="relative flex h-12 w-12 items-center justify-center rounded-full bg-navy-950/55 p-1.5 backdrop-blur-sm"
      role="img"
      aria-label={`${formatPercent(clamped, 0)} financé`}
    >
      <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="22" cy="22" r={RING_RADIUS} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="4" />
        <circle
          cx="22"
          cy="22"
          r={RING_RADIUS}
          fill="none"
          stroke="#34D399"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={`${(clamped / 100) * RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
          style={{ transition: 'stroke-dasharray 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <span className="amount text-2xs font-bold text-white">{Math.round(clamped)}%</span>
    </span>
  );
}

/**
 * Carte de bien : photo, anneau de financement, badges, prix par part
 * et sélection pour le comparateur.
 *
 * @param {{
 *   property: import('@/services/index.js').Property,
 *   className?: string,
 *   view?: 'grid'|'list',
 *   compareSelected?: boolean,
 *   onCompareChange?: (propertyId: string) => void
 * }} props
 */
export function PropertyCard({ property, className, view = 'grid', compareSelected = false, onCompareChange }) {
  if (!property) return null;

  const percent = ratioPercent(property.soldTokens, property.totalTokens);
  const status = getFundingStatus(percent);
  const availableTokens = BigInt(property.availableTokens ?? '0');
  const yieldPercent =
    property.expectedYieldPercent === null || property.expectedYieldPercent === undefined
      ? null
      : Number(property.expectedYieldPercent);
  const href = `/properties/${property.propertyId}`;
  const isList = view === 'list';

  return (
    <article
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-3xl border border-line/60 bg-raised shadow-soft transition-all duration-300 ease-smooth hover:-translate-y-1 hover:shadow-card',
        isList && 'sm:flex-row',
        className,
      )}
    >
      <div className={cn('relative shrink-0', isList && 'sm:w-64 lg:w-72')}>
        <SafeImage
          src={property.imageUrl}
          alt={`Photo du bien ${property.title}`}
          className="aspect-[16/9] w-full sm:h-full"
          imgClassName="transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {property.propertyType ? (
              <Badge variant="solid-light" size="sm">
                {property.propertyType}
              </Badge>
            ) : null}
            {status ? (
              <Badge variant={status.variant} size="sm">
                {status.label}
              </Badge>
            ) : null}
          </div>
          {Number.isFinite(yieldPercent) ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-navy-950/60 px-2 py-1 text-2xs font-semibold leading-none text-white backdrop-blur-sm">
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
              {formatPercent(yieldPercent)}
            </span>
          ) : null}
        </div>
        <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
          <FundingRing percent={percent} />
          {onCompareChange ? (
            <button
              type="button"
              onClick={() => onCompareChange(property.propertyId)}
              aria-pressed={compareSelected}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-2xs font-semibold backdrop-blur-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald',
                compareSelected
                  ? 'bg-brand-emerald-500 text-white'
                  : 'bg-navy-950/55 text-white hover:bg-navy-950/80',
              )}
            >
              {compareSelected ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{compareSelected ? 'Sélectionné' : 'Comparer'}</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className="flex items-center gap-1.5 text-sm text-ink-muted">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{property.location}</span>
        </p>

        <h3 className="font-display text-xl font-bold leading-snug text-ink">
          <Link
            to={href}
            className="rounded-md transition-colors duration-150 hover:text-brand-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald dark:hover:text-brand-emerald-300"
          >
            {property.title}
          </Link>
        </h3>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Prix par part
            </span>
            <span className="mt-0.5 block font-display text-2xl font-bold text-ink">
              {formatEthAmount(property.pricePerToken)}
            </span>
          </div>
          <span className="amount shrink-0 text-xs text-ink-subtle">
            {availableTokens > 0n
              ? `${formatNumber(availableTokens.toString())} parts restantes`
              : 'Plus de parts disponibles'}
          </span>
        </div>

        <Button
          to={href}
          variant="secondary"
          size="sm"
          fullWidth
          rightIcon={ArrowRight}
          className="mt-auto"
        >
          Voir le bien
        </Button>
      </div>
    </article>
  );
}

export default PropertyCard;

