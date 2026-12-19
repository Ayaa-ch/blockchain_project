import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/Badge.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { ProgressBar } from '@/components/ui/ProgressBar.jsx';
import { SafeImage } from '@/components/ui/SafeImage.jsx';
import { cn } from '@/lib/cn.js';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  ratioPercent,
} from '@/services/index.js';

/** Statut de financement affiché en pastille sur la photo. */
function getFundingStatus(percent) {
  if (percent >= 100) return { label: 'Complet', variant: 'neutral' };
  if (percent >= 90) return { label: 'Bientôt complet', variant: 'warning' };
  if (percent <= 36) return { label: 'Nouveau', variant: 'emerald' };
  return null;
}

/**
 * Carte de bien (marketplace, accueil) : photo, badges, prix par part,
 * financement et lien vers la fiche détaillée.
 *
 * @param {{property: import('@/services/index.js').Property, className?: string}} props
 */
export function PropertyCard({ property, className }) {
  if (!property) return null;

  const percent = ratioPercent(property.soldTokens, property.totalTokens);
  const status = getFundingStatus(percent);
  const availableTokens = BigInt(property.availableTokens ?? '0');
  const yieldPercent =
    property.expectedYieldPercent === null || property.expectedYieldPercent === undefined
      ? null
      : Number(property.expectedYieldPercent);
  const href = `/properties/${property.propertyId}`;

  return (
    <article
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-raised shadow-soft transition-all duration-200 hover:-translate-y-1 hover:border-navy-200 hover:shadow-card dark:hover:border-navy-600',
        className,
      )}
    >
      <div className="relative">
        <SafeImage
          src={property.imageUrl}
          alt={`Photo du bien ${property.title}`}
          className="aspect-[16/9] w-full"
          imgClassName="transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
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
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-navy-950/70 px-2.5 py-1 text-2xs font-semibold leading-none text-white backdrop-blur-sm">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              {formatPercent(yieldPercent)}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className="flex items-center gap-1.5 text-sm text-ink-muted">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{property.location}</span>
        </p>

        <h3 className="font-display text-xl font-semibold leading-snug text-ink">
          <Link
            to={href}
            className="rounded-md transition-colors duration-150 hover:text-brand-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald dark:hover:text-brand-emerald-300"
          >
            {property.title}
          </Link>
        </h3>

        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Prix par part
            </span>
            <span className="mt-0.5 block font-display text-2xl font-semibold tabular-nums text-ink">
              {formatCurrency(property.pricePerToken)}
            </span>
          </div>
          <div className="shrink-0 text-right">
            <span className="block text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Rendement indicatif
            </span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums text-brand-gold-700 dark:text-brand-gold-300">
              {Number.isFinite(yieldPercent) ? formatPercent(yieldPercent) : '—'}
            </span>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-ink-subtle">
            <span className="font-medium tabular-nums text-ink-muted">
              {formatPercent(percent, 0)} financé
            </span>
            <span className="tabular-nums">
              {availableTokens > 0n
                ? `${formatNumber(availableTokens.toString())} parts restantes`
                : 'Plus de parts disponibles'}
            </span>
          </div>
          <ProgressBar
            value={percent}
            size="sm"
            label={`Financement : ${formatPercent(percent, 0)}`}
            className="mt-2"
          />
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
