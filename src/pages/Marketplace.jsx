import { useMemo, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal, Tag, X } from 'lucide-react';
import env from '@/config/env.js';
import { useProperties } from '@/hooks/useProperties.js';
import { formatNumber, rawToNumber } from '@/services';
import { PropertyCard } from '@/components/business/PropertyCard.jsx';
import { PropertyCardSkeleton } from '@/components/ui/Skeleton.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { ErrorState } from '@/components/ui/ErrorState.jsx';
import { Card } from '@/components/ui/Card.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { EmptyMarketplaceIllustration } from '@/components/illustrations/Illustrations.jsx';

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommandés' },
  { value: 'price-asc', label: 'Prix par part : croissant' },
  { value: 'price-desc', label: 'Prix par part : décroissant' },
  { value: 'availability', label: 'Disponibilité (parts restantes)' },
  { value: 'yield', label: 'Rendement décroissant' },
];

const INITIAL_FILTERS = {
  search: '',
  type: 'all',
  minPrice: '',
  maxPrice: '',
  sort: 'recommended',
};

/** Minuscule sans accents, pour une recherche tolérante (é = e). */
const normalize = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const toPrice = (property) => rawToNumber(property?.pricePerToken, env.paymentTokenDecimals);

/**
 * Marketplace : recherche, filtres par type et fourchette de prix, tri,
 * grille responsive avec squelettes, états vide et erreur.
 */
export function Marketplace() {
  const { data, isLoading, error, refetch } = useProperties();
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const properties = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const types = useMemo(
    () =>
      Array.from(new Set(properties.map((property) => property.propertyType).filter(Boolean))).sort(
        (a, b) => a.localeCompare(b, 'fr'),
      ),
    [properties],
  );

  const filtered = useMemo(() => {
    const search = normalize(filters.search);
    const min = filters.minPrice === '' ? null : Number(filters.minPrice);
    const max = filters.maxPrice === '' ? null : Number(filters.maxPrice);

    const result = properties.filter((property) => {
      if (search) {
        const haystack = normalize(
          `${property.title} ${property.location} ${property.propertyType || ''}`,
        );
        if (!haystack.includes(search)) return false;
      }
      if (filters.type !== 'all' && property.propertyType !== filters.type) return false;
      const price = toPrice(property);
      if (min !== null && Number.isFinite(min) && price < min) return false;
      if (max !== null && Number.isFinite(max) && price > max) return false;
      return true;
    });

    switch (filters.sort) {
      case 'price-asc':
        result.sort((a, b) => toPrice(a) - toPrice(b));
        break;
      case 'price-desc':
        result.sort((a, b) => toPrice(b) - toPrice(a));
        break;
      case 'availability':
        result.sort((a, b) => Number(b.availableTokens) - Number(a.availableTokens));
        break;
      case 'yield':
        result.sort((a, b) => (b.expectedYieldPercent || 0) - (a.expectedYieldPercent || 0));
        break;
      default:
        result.sort((a, b) => Number(a.propertyId) - Number(b.propertyId));
    }
    return result;
  }, [properties, filters]);

  const hasActiveFilters =
    filters.search !== '' ||
    filters.type !== 'all' ||
    filters.minPrice !== '' ||
    filters.maxPrice !== '' ||
    filters.sort !== 'recommended';

  const updateFilter = (name, value) =>
    setFilters((current) => ({ ...current, [name]: value }));

  const resetFilters = () => setFilters(INITIAL_FILTERS);

  const showSkeletons = isLoading && !data;
  const marketplaceIsEmpty = !isLoading && !error && properties.length === 0;

  return (
    <div className="container-page py-8 sm:py-12">
      <header className="max-w-3xl">
        <p className="eyebrow">Investir</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem]">
          La marketplace des biens d'exception
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
          Des biens sélectionnés avec soin, accessibles dès la première part. Comparez les
          rendements, filtrez selon votre budget et composez votre patrimoine.
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-subtle">
          <Tag className="h-3.5 w-3.5" aria-hidden="true" />
          Prix affichés par part, en {env.paymentTokenSymbol}.
        </p>
      </header>

      <Card className="mt-7 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="market-search" className="field-label">
              Recherche
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                id="market-search"
                type="search"
                value={filters.search}
                onChange={(event) => updateFilter('search', event.target.value)}
                placeholder="Titre, ville, type de bien…"
                className="field-input pl-9 pr-9"
              />
              {filters.search ? (
                <button
                  type="button"
                  onClick={() => updateFilter('search', '')}
                  aria-label="Effacer la recherche"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-subtle transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          <div>
            <label htmlFor="market-type" className="field-label">
              Type de bien
            </label>
            <select
              id="market-type"
              className="field-input"
              value={filters.type}
              onChange={(event) => updateFilter('type', event.target.value)}
            >
              <option value="all">Tous les types</option>
              {types.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="market-min" className="field-label">
              Prix min.
            </label>
            <div className="relative">
              <input
                id="market-min"
                type="number"
                inputMode="numeric"
                min="0"
                value={filters.minPrice}
                onChange={(event) => updateFilter('minPrice', event.target.value)}
                placeholder="0"
                className="field-input pr-14"
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-ink-subtle">
                {env.paymentTokenSymbol}
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="market-max" className="field-label">
              Prix max.
            </label>
            <div className="relative">
              <input
                id="market-max"
                type="number"
                inputMode="numeric"
                min="0"
                value={filters.maxPrice}
                onChange={(event) => updateFilter('maxPrice', event.target.value)}
                placeholder="Illimité"
                className="field-input pr-14"
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-ink-subtle">
                {env.paymentTokenSymbol}
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="market-sort" className="field-label">
              Trier par
            </label>
            <select
              id="market-sort"
              className="field-input"
              value={filters.sort}
              onChange={(event) => updateFilter('sort', event.target.value)}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <p className="inline-flex items-center gap-1.5 text-xs text-ink-subtle">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            {showSkeletons
              ? 'Chargement des biens…'
              : `${formatNumber(filtered.length)} bien${filtered.length > 1 ? 's' : ''} trouvé${filtered.length > 1 ? 's' : ''} sur ${formatNumber(properties.length)}`}
          </p>
          {hasActiveFilters ? (
            <Button variant="ghost" size="xs" leftIcon={RotateCcw} onClick={resetFilters}>
              Réinitialiser les filtres
            </Button>
          ) : null}
        </div>
      </Card>

      <section aria-label="Résultats" className="mt-7">
        {error ? (
          <ErrorState
            title="Impossible de charger la marketplace"
            error={error}
            onRetry={() => refetch()}
          />
        ) : showSkeletons ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <PropertyCardSkeleton key={index} />
            ))}
          </div>
        ) : marketplaceIsEmpty ? (
          <EmptyState
            illustration={<EmptyMarketplaceIllustration />}
            title="Aucun bien disponible pour le moment"
            description="De nouveaux biens sont régulièrement ajoutés à la plateforme. Revenez bientôt ou explorez le reste de l'application."
            action={
              <Button variant="primary" onClick={() => refetch()}>
                Réessayer
              </Button>
            }
            secondaryAction={
              <Button to="/" variant="secondary">
                Retour à l'accueil
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            illustration={<EmptyMarketplaceIllustration />}
            title="Aucun bien ne correspond à vos critères"
            description="Essayez d'élargir votre recherche : retirez un filtre, augmentez le prix maximum ou changez de type de bien."
            action={
              <Button variant="primary" leftIcon={RotateCcw} onClick={resetFilters}>
                Réinitialiser les filtres
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((property) => (
              <PropertyCard key={property.propertyId} property={property} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Marketplace;


