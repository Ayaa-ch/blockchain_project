import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Clock,
  Coins,
  History,
  MapPin,
  Percent,
  RefreshCw,
  Tag,
} from 'lucide-react';
import { useProperty } from '@/hooks/useProperty.js';
import { useIncome } from '@/hooks/useIncome.js';
import { useWallet } from '@/hooks/useWallet.js';
import { useAsync } from '@/hooks/useAsync.js';
import {
  ERROR_CODES,
  formatCurrency,
  formatEthAmount,
  formatNumber,
  formatPercent,
  getErrorMessage,
  propertyService,
} from '@/services';
import { Card } from '@/components/ui/Card.jsx';
import { Badge } from '@/components/ui/Badge.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { ErrorState } from '@/components/ui/ErrorState.jsx';
import { PropertyGallery } from '@/components/business/PropertyGallery.jsx';
import { BuyPanel } from '@/components/business/BuyPanel.jsx';
import { DistributionTable } from '@/components/business/DistributionTable.jsx';
import { ClaimIncomeButton } from '@/components/business/ClaimIncomeButton.jsx';
import { NotFoundIllustration } from '@/components/illustrations/Illustrations.jsx';

const toBigIntSafe = (value) => {
  try {
    return BigInt(value ?? '0');
  } catch {
    return 0n;
  }
};

/** Tuile d'indicateur clé (prix, parts, rendement). */
function KeyIndicator({ icon: Icon, label, value, accent = false }) {
  return (
    <div className="rounded-2xl border border-line bg-raised p-4 shadow-soft">
      <span
        className={
          accent
            ? 'flex h-9 w-9 items-center justify-center rounded-xl bg-brand-emerald-50 text-brand-emerald-700 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-300'
            : 'flex h-9 w-9 items-center justify-center rounded-xl bg-navy-50 text-navy-700 dark:bg-navy-400/10 dark:text-navy-200'
        }
        aria-hidden="true"
      >
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-3 text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">{label}</p>
      <p className="mt-1 font-display text-xl font-semibold tabular-nums text-ink">{value}</p>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div aria-hidden="true" className="container-page py-8 sm:py-10">
      <Skeleton className="h-4 w-56" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-8">
          <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="aspect-[4/3] rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-28 rounded-2xl" />
            ))}
          </div>
        </div>
        <Skeleton className="h-[420px] w-full rounded-2xl" />
      </div>
    </div>
  );
}

/**
 * Page détail d'un bien (version minimale) : fil d'Ariane, galerie, titre,
 * 3 chiffres clés, description, détention, historique des revenus en accordéon
 * et panneau d'achat sticky.
 */
export function PropertyDetail() {
  const { propertyId } = useParams();
  const { data: wallet, refreshBalance } = useWallet();
  const { data: property, isLoading, error, refetch } = useProperty(propertyId);
  const {
    data: income,
    isLoading: incomeLoading,
    error: incomeError,
    refetch: refetchIncome,
  } = useIncome(propertyId, wallet.address);
  const tokenBalance = useAsync(
    async () => (wallet.address ? propertyService.getTokenBalance(propertyId, wallet.address) : '0'),
    [propertyId, wallet.address],
    { enabled: Boolean(propertyId), initialData: '0' },
  );

  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);

  const history = useMemo(
    () =>
      [...(income?.history || [])].sort(
        (a, b) => new Date(b?.timestamp || 0) - new Date(a?.timestamp || 0),
      ),
    [income],
  );
  const claimableRaw = income?.claimable?.claimableRaw || '0';

  const handlePurchased = () => {
    refetch();
    tokenBalance.refetch();
  };

  const handleClaimed = async () => {
    await Promise.all([refetchIncome(), refreshBalance()]);
  };

  if (isLoading) return <DetailSkeleton />;

  if (error || !property) {
    const notFound = Boolean(
      error &&
        (error.code === ERROR_CODES.INVALID_INPUT || /introuvable/i.test(error.message || '')),
    );
    return (
      <div className="container-page py-12 sm:py-16">
        {notFound ? (
          <Card className="mx-auto max-w-2xl">
            <EmptyState
              illustration={<NotFoundIllustration />}
              title="Ce bien est introuvable"
              description={
                error ? getErrorMessage(error) : "Le bien demandé n'existe pas ou n'est plus disponible."
              }
              action={
                <Button to="/marketplace" variant="primary" leftIcon={ArrowLeft}>
                  Retour à la marketplace
                </Button>
              }
              secondaryAction={
                <Button variant="secondary" leftIcon={RefreshCw} onClick={() => refetch()}>
                  Réessayer
                </Button>
              }
            />
          </Card>
        ) : (
          <ErrorState
            title="Impossible de charger ce bien"
            error={error}
            onRetry={() => refetch()}
            className="mx-auto max-w-2xl"
          />
        )}
      </div>
    );
  }

  const yieldPercent = property.expectedYieldPercent;
  const totalTokens = Number(property.totalTokens) || 0;
  const availableTokens = Number(property.availableTokens) || 0;
  const myBalance = Number(tokenBalance.data || 0);
  const ownershipPercent = totalTokens > 0 ? (myBalance / totalTokens) * 100 : 0;
  const canClaim =
    Boolean(wallet.address) && !incomeLoading && toBigIntSafe(claimableRaw) > 0n;
  const description = property.description || "Aucune description n'a été renseignée pour ce bien.";
  const hasLongDescription = description.length > 180;
  const visibleHistory = showAllHistory ? history : history.slice(0, 5);

  return (
    <div className="container-page py-8 sm:py-10">
      <nav aria-label="Fil d'Ariane" className="flex items-center gap-1.5 text-sm text-ink-muted">
        <Link to="/" className="rounded transition-colors hover:text-ink">Accueil</Link>
        <ChevronRight className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
        <Link to="/marketplace" className="rounded transition-colors hover:text-ink">Marketplace</Link>
        <ChevronRight className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
        <span className="truncate font-medium text-ink" aria-current="page">{property.title}</span>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-10">
        <div className="contents lg:col-start-1 lg:row-start-1 lg:block lg:min-w-0 lg:space-y-8">
          {/* Galerie */}
          <div className="relative order-1">
            <PropertyGallery images={property.gallery} title={property.title} />
            <Badge variant="solid-light" size="sm" className="absolute left-3 top-3 z-10">
              {property.propertyType || 'Bien immobilier'}
            </Badge>
          </div>

          {/* Titre + localisation */}
          <header className="order-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
                {property.title}
              </h1>
              {!property.isPublished ? (
                <Badge variant="warning" icon={Clock}>
                  Brouillon
                </Badge>
              ) : null}
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-muted sm:text-base">
              <MapPin className="h-4 w-4 shrink-0 text-brand-emerald-600 dark:text-brand-emerald-400" aria-hidden="true" />
              {property.location}
            </p>
          </header>

          {/* Chiffres clés */}
          <section aria-label="Chiffres clés" className="order-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <KeyIndicator
              icon={Coins}
              label="Prix par part"
              value={formatEthAmount(property.pricePerToken)}
            />
            <KeyIndicator
              icon={Tag}
              label="Parts disponibles"
              value={`${formatNumber(availableTokens)} sur ${formatNumber(totalTokens)}`}
            />
            <KeyIndicator
              icon={Percent}
              label="Rendement indicatif"
              value={yieldPercent !== null && yieldPercent !== undefined ? formatPercent(yieldPercent) : '—'}
              accent
            />
          </section>

          {/* À propos */}
          <section className="order-5" aria-labelledby="about-title">
            <h2 id="about-title" className="font-display text-2xl font-semibold text-ink">
              À propos de ce bien
            </h2>
            <p
              className={
                descriptionExpanded
                  ? 'mt-3 whitespace-pre-line text-[0.95rem] leading-relaxed text-ink-muted'
                  : 'mt-3 line-clamp-3 whitespace-pre-line text-[0.95rem] leading-relaxed text-ink-muted'
              }
            >
              {description}
            </p>
            {hasLongDescription || descriptionExpanded ? (
              <button
                type="button"
                onClick={() => setDescriptionExpanded((current) => !current)}
                aria-expanded={descriptionExpanded}
                className="mt-2 rounded text-sm font-semibold text-brand-emerald-700 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald dark:text-brand-emerald-300"
              >
                {descriptionExpanded ? 'Réduire' : 'Lire la suite'}
              </button>
            ) : null}
          </section>

          {/* Détention de l'utilisateur */}
          {myBalance > 0 ? (
            <p className="order-6 text-sm text-ink-muted">
              Vous détenez {formatNumber(myBalance)} parts ({formatPercent(ownershipPercent, 2)}).
            </p>
          ) : null}

          {/* Historique des revenus (accordéon fermé par défaut) */}
          <section className="order-7 overflow-hidden rounded-2xl border border-line/70 bg-raised shadow-soft">
            <h2>
              <button
                type="button"
                aria-expanded={historyOpen}
                aria-controls="property-income-history"
                onClick={() => setHistoryOpen((current) => !current)}
                className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors duration-150 hover:bg-subtle/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-emerald sm:px-5"
              >
                <span className="flex min-w-0 items-center gap-2.5 font-display text-lg font-semibold text-ink">
                  <History className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                  Historique des revenus
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  {toBigIntSafe(claimableRaw) > 0n ? (
                    <span className="text-xs font-semibold text-brand-emerald-700 dark:text-brand-emerald-300 sm:text-sm">
                      À réclamer : {formatCurrency(claimableRaw)}
                    </span>
                  ) : null}
                  <ChevronDown
                    className={
                      historyOpen
                        ? 'h-5 w-5 rotate-180 text-ink-subtle transition-transform duration-200'
                        : 'h-5 w-5 text-ink-subtle transition-transform duration-200'
                    }
                    aria-hidden="true"
                  />
                </span>
              </button>
            </h2>

            <div
              id="property-income-history"
              hidden={!historyOpen}
              className="border-t border-line/70 px-4 pb-5 pt-4 sm:px-5"
            >
              {incomeError ? (
                <ErrorState
                  compact
                  title="Impossible de charger les revenus"
                  error={incomeError}
                  onRetry={() => refetchIncome()}
                />
              ) : (
                <>
                  <DistributionTable
                    distributions={visibleHistory}
                    isLoading={incomeLoading}
                  />
                  {history.length > 5 && !showAllHistory ? (
                    <button
                      type="button"
                      onClick={() => setShowAllHistory(true)}
                      className="mt-3 rounded text-sm font-semibold text-brand-emerald-700 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald dark:text-brand-emerald-300"
                    >
                      Voir tout
                    </button>
                  ) : null}
                  {canClaim ? (
                    <ClaimIncomeButton
                      propertyId={property.propertyId}
                      onClaimed={handleClaimed}
                      size="sm"
                      className="mt-4"
                    />
                  ) : null}
                </>
              )}
            </div>
          </section>
        </div>

        {/* Panneau d'achat */}
        <aside className="order-4 min-w-0 lg:col-start-2 lg:row-start-1">
          <BuyPanel property={property} onPurchased={handlePurchased} />
        </aside>
      </div>
    </div>
  );
}

export default PropertyDetail;
