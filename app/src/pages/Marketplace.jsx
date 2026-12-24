import { useMemo, useState } from 'react';
import {
  GitCompareArrows,
  LayoutGrid,
  List,
  Map as MapIcon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import { useProperties } from '@/hooks/useProperties.js';
import { useToast } from '@/context/ToastContext.jsx';
import { ETH_DECIMALS, formatNumber, rawToNumber } from '@/services';
import { cn } from '@/lib/cn.js';
import { Button } from '@/components/ui/Button.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { ErrorState } from '@/components/ui/ErrorState.jsx';
import { PropertyCardSkeleton, Skeleton } from '@/components/ui/Skeleton.jsx';
import { SafeImage } from '@/components/ui/SafeImage.jsx';
import { PropertyCard } from '@/components/business/PropertyCard.jsx';
import { MarketplaceMapView } from '@/components/marketplace/MarketplaceMapView.jsx';
import { PropertyComparator } from '@/components/marketplace/PropertyComparator.jsx';
import { EmptyMarketplaceIllustration } from '@/components/illustrations/Illustrations.jsx';

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommandés' },
  { value: 'price-asc', label: 'Prix par part : croissant' },
  { value: 'price-desc', label: 'Prix par part : décroissant' },
  { value: 'availability', label: 'Disponibilité (parts restantes)' },
  { value: 'yield', label: 'Rendement décroissant' },
];

const VIEW_OPTIONS = [
  { value: 'grid', label: 'Grille', icon: LayoutGrid },
  { value: 'list', label: 'Liste', icon: List },
  { value: 'map', label: 'Carte', icon: MapIcon },
];

const MAX_COMPARE = 3;

const INITIAL_FILTERS = { search: '', type: 'all', sort: 'recommended' };

/** Minuscule sans accents, pour une recherche tolérante (é = e). */
const normalize = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const toPrice = (property) => rawToNumber(property?.pricePerToken, ETH_DECIMALS);

/**
 * Marketplace : recherche, pastilles de filtres, tri, vues Grille/Liste/Carte
 * et comparateur de 2 à 3 biens.
 */
export function Marketplace() {
  const { data, isLoading, error, refetch } = useProperties();
  const toast = useToast();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [view, setView] = useState('grid');
  const [selectedIds, setSelectedIds] = useState([]);
  const [comparatorOpen, setComparatorOpen] = useState(false);
  const [mapSelectedId, setMapSelectedId] = useState(null);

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

    const result = properties.filter((property) => {
      if (search) {
        const haystack = normalize(`${property.title} ${property.location} ${property.propertyType || ''}`);
        if (!haystack.includes(search)) return false;
      }
      if (filters.type !== 'all' && property.propertyType !== filters.type) return false;
      return true;
    });

    switch (filters.sort) {
      case 'price-asc': result.sort((a, b) => toPrice(a) - toPrice(b)); break;
      case 'price-desc': result.sort((a, b) => toPrice(b) - toPrice(a)); break;
      case 'availability': result.sort((a, b) => Number(b.availableTokens) - Number(a.availableTokens)); break;
      case 'yield': result.sort((a, b) => (b.expectedYieldPercent || 0) - (a.expectedYieldPercent || 0)); break;
      default: result.sort((a, b) => Number(a.propertyId) - Number(b.propertyId));
    }
    return result;
  }, [properties, filters]);

  const hasActiveFilters =
    filters.search !== '' || filters.type !== 'all' || filters.sort !== 'recommended';

  const updateFilter = (name, value) => setFilters((current) => ({ ...current, [name]: value }));
  const resetFilters = () => setFilters(INITIAL_FILTERS);

  const toggleCompare = (propertyId) => {
    setSelectedIds((current) => {
      if (current.includes(propertyId)) return current.filter((id) => id !== propertyId);
      if (current.length >= MAX_COMPARE) {
        toast.info('Comparateur complet', `Vous pouvez comparer ${MAX_COMPARE} biens au maximum.`);
        return current;
      }
      return [...current, propertyId];
    });
  };

  const showSkeletons = isLoading && !data;
  const marketplaceIsEmpty = !isLoading && !error && properties.length === 0;

  return (
    <div className="container-page py-8 sm:py-12">
      <section className="relative overflow-hidden rounded-3xl bg-navy-950 text-white">
        <div className="absolute inset-0" aria-hidden="true">
          <SafeImage
            src="/images/properties/villa-azur-cover.jpg"
            alt=""
            eager
            className="h-full w-full"
            imgClassName="object-cover"
          />
        </div>
        <div
          className="absolute inset-0 bg-gradient-to-r from-navy-950/90 via-navy-950/50 to-navy-950/10"
          aria-hidden="true"
        />
        <div className="relative z-10 px-6 py-14 sm:px-10 sm:py-20 lg:px-14">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-emerald-300">
            Investir
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            La marketplace des biens d'exception
          </h1>
          <div className="relative mt-8 max-w-xl">
            <label htmlFor="market-search" className="sr-only">
              Rechercher un bien
            </label>
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
              aria-hidden="true"
            />
            <input
              id="market-search"
              type="search"
              value={filters.search}
              onChange={(event) => updateFilter('search', event.target.value)}
              placeholder="Rechercher un bien, une ville…"
              className="h-12 w-full rounded-full border border-white/60 bg-white/95 pl-11 pr-4 text-sm text-navy-900 shadow-card placeholder:text-navy-400 focus:border-white focus:outline-none focus:ring-2 focus:ring-white/70"
            />
          </div>
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-white/75">
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            Prix affichés par part, en ETH.
          </p>

          <div className="mt-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="market-sort" className="sr-only">Trier les biens</label>
            <select
              id="market-sort"
              value={filters.sort}
              onChange={(event) => updateFilter('sort', event.target.value)}
              className="field-input h-10 w-auto min-w-[12rem] py-0 text-sm"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>

            <div
              className="flex items-center gap-0.5 rounded-full border border-line/70 bg-subtle/80 p-1"
              role="group"
              aria-label="Mode d'affichage"
            >
              {VIEW_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = view === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setView(option.value)}
                    aria-pressed={active}
                    aria-label={`Vue ${option.label}`}
                    title={`Vue ${option.label}`}
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald',
                      active
                        ? 'bg-raised text-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink',
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/25 pt-3">
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-white/70" aria-hidden="true" />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrer par type de bien">
            {[{ value: 'all', label: 'Tous' }, ...types.map((type) => ({ value: type, label: type }))].map((option) => {
              const active = filters.type === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => updateFilter('type', option.value)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald',
                    active
                      ? 'border-transparent bg-ink text-surface shadow-xs dark:bg-white dark:text-navy-950'
                      : 'border-line/80 bg-raised text-ink-muted hover:border-navy-200 hover:text-ink dark:hover:border-navy-500',
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilters ? (
            <Button
              variant="secondary"
              size="xs"
              leftIcon={RotateCcw}
              onClick={resetFilters}
              className="ml-auto"
            >
              Réinitialiser
            </Button>
          ) : null}
        </div>
      </div>
        </div>
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="font-medium text-ink-muted" aria-live="polite">
          {showSkeletons
            ? 'Chargement des biens…'
            : `${formatNumber(filtered.length)} bien${filtered.length > 1 ? 's' : ''} affiché${filtered.length > 1 ? 's' : ''} sur ${formatNumber(properties.length)}`}
        </p>
        {selectedIds.length > 0 ? (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-indigo-700 dark:text-brand-indigo-300">
            <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
            {selectedIds.length} bien{selectedIds.length > 1 ? 's' : ''} dans le comparateur
          </p>
        ) : null}
      </div>

      <section aria-label="Résultats" className="mt-5">
        {error ? (
          <ErrorState title="Impossible de charger la marketplace" error={error} onRetry={() => refetch()} />
        ) : showSkeletons ? (
          view === 'map' ? (
            <Skeleton className="h-[420px] w-full rounded-3xl" />
          ) : view === 'list' ? (
            <div className="flex flex-col gap-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <PropertyCardSkeleton key={index} />
              ))}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <PropertyCardSkeleton key={index} />
              ))}
            </div>
          )
        ) : marketplaceIsEmpty ? (
          <EmptyState
            illustration={<EmptyMarketplaceIllustration />}
            title="Aucun bien disponible pour le moment"
            description="De nouveaux biens sont régulièrement ajoutés à la plateforme. Revenez bientôt ou explorez le reste de l'application."
            action={<Button variant="primary" onClick={() => refetch()}>Réessayer</Button>}
            secondaryAction={<Button to="/" variant="secondary">Retour à l'accueil</Button>}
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
        ) : view === 'map' ? (
          <MarketplaceMapView
            properties={filtered}
            selectedId={mapSelectedId}
            onSelect={setMapSelectedId}
          />
        ) : view === 'list' ? (
          <div className="flex flex-col gap-4">
            {filtered.map((property) => (
              <PropertyCard
                key={property.propertyId}
                property={property}
                view="list"
                compareSelected={selectedIds.includes(property.propertyId)}
                onCompareChange={toggleCompare}
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((property) => (
              <PropertyCard
                key={property.propertyId}
                property={property}
                compareSelected={selectedIds.includes(property.propertyId)}
                onCompareChange={toggleCompare}
              />
            ))}
          </div>
        )}
      </section>

      {selectedIds.length > 0 ? (
        <div className="sticky bottom-4 z-30 mt-6 rounded-3xl border border-line/60 bg-raised/90 p-3 shadow-float backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {selectedIds.map((id) => {
                const property = properties.find((item) => item.propertyId === String(id));
                if (!property) return null;
                return (
                  <span
                    key={id}
                    className="inline-flex max-w-full items-center gap-2 rounded-full border border-line/70 bg-subtle/70 py-1 pl-1 pr-2 text-xs font-medium text-ink"
                  >
                    <img src={property.imageUrl} alt="" className="h-6 w-8 rounded-full object-cover" />
                    <span className="max-w-[9rem] truncate">{property.title}</span>
                    <button
                      type="button"
                      onClick={() => toggleCompare(id)}
                      aria-label={`Retirer ${property.title} du comparateur`}
                      className="rounded-full p-0.5 text-ink-subtle transition-colors hover:bg-line hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])}>
                Vider
              </Button>
              <Button
                size="sm"
                leftIcon={GitCompareArrows}
                disabled={selectedIds.length < 2}
                onClick={() => setComparatorOpen(true)}
              >
                Comparer ({selectedIds.length})
              </Button>
            </div>
          </div>
          {selectedIds.length < 2 ? (
            <p className="mt-2 text-2xs text-ink-subtle">
              Sélectionnez au moins 2 biens pour lancer la comparaison (3 maximum).
            </p>
          ) : null}
        </div>
      ) : null}

      <PropertyComparator
        properties={properties}
        selectedIds={selectedIds}
        open={comparatorOpen}
        onClose={() => setComparatorOpen(false)}
        onRemove={(id) => {
          const next = selectedIds.filter((selected) => selected !== id);
          setSelectedIds(next);
          if (next.length < 2) setComparatorOpen(false);
        }}
      />
    </div>
  );
}

export default Marketplace;


