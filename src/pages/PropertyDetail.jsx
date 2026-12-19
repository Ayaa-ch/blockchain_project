import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Coins,
  FileCheck2,
  FileText,
  History,
  Leaf,
  MapPin,
  Percent,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { useProperty } from '@/hooks/useProperty.js';
import { useIncome } from '@/hooks/useIncome.js';
import { useWallet } from '@/hooks/useWallet.js';
import {
  ERROR_CODES,
  formatCurrency,
  formatNumber,
  formatPercent,
  getErrorMessage,
} from '@/services';
import { cn } from '@/lib/cn.js';
import { Card } from '@/components/ui/Card.jsx';
import { Badge } from '@/components/ui/Badge.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { Tabs } from '@/components/ui/Tabs.jsx';
import { Tooltip } from '@/components/ui/Tooltip.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { ErrorState } from '@/components/ui/ErrorState.jsx';
import { PropertyGallery } from '@/components/business/PropertyGallery.jsx';
import { BuyPanel } from '@/components/business/BuyPanel.jsx';
import { IncomeSummary } from '@/components/business/IncomeSummary.jsx';
import { DistributionTable } from '@/components/business/DistributionTable.jsx';
import { ClaimIncomeButton } from '@/components/business/ClaimIncomeButton.jsx';
import {
  LocationMapIllustration,
  NotFoundIllustration,
} from '@/components/illustrations/Illustrations.jsx';

/** Documents juridiques et financiers (aperçus non téléchargeables pour le moment). */
const DOCUMENTS = [
  {
    id: 'title',
    title: 'Titre de propriété',
    description: 'Acte authentique et certificat de propriété du bien.',
    icon: FileCheck2,
  },
  {
    id: 'dpe',
    title: 'Diagnostic de performance énergétique',
    description: 'Consommation énergétique et émissions de gaz à effet de serre.',
    icon: Leaf,
  },
  {
    id: 'expertise',
    title: "Rapport d'expertise immobilière",
    description: 'Évaluation indépendante de la valeur vénale du bien.',
    icon: ClipboardCheck,
  },
  {
    id: 'lease',
    title: 'Contrat de bail',
    description: 'Bail en cours, locataire et conditions de location.',
    icon: ScrollText,
  },
  {
    id: 'financials',
    title: 'États financiers du bien',
    description: 'Charges, travaux et revenus locatifs des derniers exercices.',
    icon: FileText,
  },
];

function toBigIntSafe(value) {
  try {
    return BigInt(value ?? '0');
  } catch {
    return 0n;
  }
}

/** Tuile d'indicateur clé (prix, parts, rendement, type). */
function KeyIndicator({ icon: Icon, label, value, accent = false, small = false }) {
  return (
    <div className="rounded-2xl border border-line bg-raised p-4 shadow-soft">
      <span
        className={cn(
          'flex h-9 w-9 items-center justify-center rounded-xl',
          accent
            ? 'bg-brand-emerald-50 text-brand-emerald-700 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-300'
            : 'bg-navy-50 text-navy-700 dark:bg-navy-400/10 dark:text-navy-200',
        )}
        aria-hidden="true"
      >
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-3 text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
        {label}
      </p>
      <p
        className={cn(
          'mt-1 text-ink',
          small ? 'text-base font-semibold' : 'font-display text-xl font-semibold',
        )}
      >
        {value}
      </p>
    </div>
  );
}

/** Squelette de chargement de la page détail. */
function DetailSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="h-4 w-56" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px]">
        <div className="space-y-6">
          <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="aspect-[16/10] rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
        <div>
          <Skeleton className="h-[520px] w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

/**
 * Page détail d'un bien : galerie + lightbox, indicateurs, onglets
 * « Historique des revenus » / « Documents » et panneau d'achat sticky.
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
  const [activeTab, setActiveTab] = useState('income');

  const history = useMemo(() => income?.history || [], [income]);
  const claimableRaw = income?.claimable?.claimableRaw || '0';
  const claimedRaw = useMemo(
    () =>
      history
        .reduce((total, item) => total + toBigIntSafe(item.myClaimed || '0'), 0n)
        .toString(),
    [history],
  );
  const pendingCount = useMemo(
    () => history.filter((item) => toBigIntSafe(item.myPending || '0') > 0n).length,
    [history],
  );

  const handlePurchased = () => {
    refetch();
  };

  const handleClaimed = async () => {
    await Promise.all([refetchIncome(), refreshBalance()]);
  };

  if (isLoading) {
    return (
      <div className="container-page py-8 sm:py-10">
        <DetailSkeleton />
      </div>
    );
  }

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
                error
                  ? getErrorMessage(error)
                  : "Le bien demandé n'existe pas ou n'est plus disponible."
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
  const canClaim = Boolean(wallet.address) && !incomeLoading && toBigIntSafe(claimableRaw) > 0n;

  let summaryNote = null;
  if (!wallet.address) {
    summaryNote =
      'Connectez votre wallet pour voir la part de revenus qui vous revient et réclamer vos loyers.';
  } else if (!incomeLoading && !incomeError && toBigIntSafe(claimableRaw) === 0n) {
    summaryNote = 'Aucun revenu en attente pour ce bien : vous êtes à jour.';
  }

  return (
    <div className="container-page py-8 sm:py-10">
      <nav aria-label="Fil d'Ariane" className="mb-5 flex items-center gap-1.5 text-sm text-ink-muted">
        <Link to="/" className="rounded transition-colors hover:text-ink">
          Accueil
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
        <Link to="/marketplace" className="rounded transition-colors hover:text-ink">
          Marketplace
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
        <span className="truncate font-medium text-ink" aria-current="page">
          {property.title}
        </span>
      </nav>

      {!property.isPublished ? (
        <div
          role="status"
          className="mb-6 flex flex-col gap-3 rounded-2xl border border-brand-warning-200 bg-brand-warning-50 p-4 text-sm text-brand-warning-800 dark:border-brand-warning-500/25 dark:bg-brand-warning-500/10 dark:text-brand-warning-200 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              <strong>Brouillon non publié.</strong> Ce bien n'apparaît pas dans la marketplace et
              ne peut pas encore être acheté.
            </span>
          </p>
          <Button to="/admin" variant="secondary" size="sm" className="shrink-0">
            Gérer dans l'administration
          </Button>
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px] xl:gap-10">
        <div className="min-w-0 space-y-8">
          <PropertyGallery images={property.gallery} title={property.title} />

          <header>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="navy" icon={Building2}>
                {property.propertyType || 'Bien immobilier'}
              </Badge>
              {property.isPublished ? (
                <Badge variant="emerald" icon={BadgeCheck}>
                  Publié
                </Badge>
              ) : (
                <Badge variant="warning" icon={Clock}>
                  Brouillon
                </Badge>
              )}
              {yieldPercent !== null && yieldPercent !== undefined ? (
                <Badge variant="gold" icon={TrendingUp}>
                  Rendement indicatif {formatPercent(yieldPercent)}
                </Badge>
              ) : null}
            </div>
            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
              {property.title}
            </h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-muted sm:text-base">
              <MapPin className="h-4 w-4 shrink-0 text-brand-emerald-600 dark:text-brand-emerald-400" aria-hidden="true" />
              {property.location}
            </p>
          </header>

          <section aria-label="Indicateurs clés" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <KeyIndicator
              icon={Coins}
              label="Prix par part"
              value={formatCurrency(property.pricePerToken)}
            />
            <KeyIndicator
              icon={Tag}
              label="Parts totales"
              value={formatNumber(Number(property.totalTokens))}
            />
            <KeyIndicator
              icon={Percent}
              label="Rendement indicatif"
              value={
                yieldPercent !== null && yieldPercent !== undefined
                  ? formatPercent(yieldPercent)
                  : '—'
              }
              accent
            />
            <KeyIndicator
              icon={Building2}
              label="Type de bien"
              value={property.propertyType || 'Autre'}
              small
            />
          </section>

          <section aria-labelledby="about-title">
            <h2 id="about-title" className="font-display text-2xl font-semibold text-ink">
              À propos de ce bien
            </h2>
            <p className="mt-3 whitespace-pre-line text-[0.95rem] leading-relaxed text-ink-muted">
              {property.description ||
                "Aucune description n'a été renseignée pour ce bien."}
            </p>
          </section>

          <section aria-labelledby="location-title">
            <h2 id="location-title" className="font-display text-2xl font-semibold text-ink">
              Localisation
            </h2>
            <div className="relative mt-3 overflow-hidden rounded-2xl border border-line bg-subtle">
              <LocationMapIllustration className="h-auto w-full" />
              <div className="absolute bottom-4 left-4 right-4 flex sm:right-auto">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/95 px-3.5 py-2 text-xs font-semibold text-navy-900 shadow-soft backdrop-blur-sm sm:text-sm">
                  <MapPin className="h-4 w-4 text-brand-emerald-600" aria-hidden="true" />
                  {property.location}
                </span>
              </div>
            </div>
            <p className="mt-2 text-xs text-ink-subtle">
              Illustration de quartier à titre indicatif.
            </p>
          </section>

          <section aria-labelledby="income-title">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="income-title" className="font-display text-2xl font-semibold text-ink">
                  Revenus &amp; documents
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Historique des loyers distribués et informations du bien.
                </p>
              </div>
              <Tabs
                ariaLabel="Sections du bien"
                idPrefix="property"
                value={activeTab}
                onChange={setActiveTab}
                tabs={[
                  { id: 'income', label: 'Historique des revenus', icon: History },
                  {
                    id: 'documents',
                    label: 'Documents',
                    icon: FileText,
                    count: DOCUMENTS.length,
                  },
                ]}
              />
            </div>

            <div
              role="tabpanel"
              id="property-panel-income"
              aria-labelledby="property-tab-income"
              hidden={activeTab !== 'income'}
              className="mt-5 space-y-5"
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
                  <IncomeSummary
                    claimableRaw={claimableRaw}
                    claimedRaw={claimedRaw}
                    pendingCount={pendingCount}
                    isLoading={incomeLoading}
                    note={summaryNote}
                    action={
                      canClaim ? (
                        <ClaimIncomeButton
                          propertyId={property.propertyId}
                          onClaimed={handleClaimed}
                          size="sm"
                        />
                      ) : null
                    }
                  />
                  <DistributionTable
                    distributions={history}
                    isLoading={incomeLoading}
                    isConnected={Boolean(wallet.address)}
                  />
                </>
              )}
            </div>

            <div
              role="tabpanel"
              id="property-panel-documents"
              aria-labelledby="property-tab-documents"
              hidden={activeTab !== 'documents'}
              className="mt-5"
            >
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-raised">
                {DOCUMENTS.map((document) => {
                  const DocumentIcon = document.icon;
                  return (
                    <li
                      key={document.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700 dark:bg-navy-400/10 dark:text-navy-200">
                        <DocumentIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink">{document.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                          {document.description}
                        </p>
                      </div>
                      <Tooltip content="Les documents officiels seront mis en ligne prochainement.">
                        <Badge variant="neutral" icon={ShieldCheck}>
                          Bientôt disponible
                        </Badge>
                      </Tooltip>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        </div>

        <div className="min-w-0">
          <BuyPanel property={property} onPurchased={handlePurchased} />
        </div>
      </div>
    </div>
  );
}

export default PropertyDetail;

