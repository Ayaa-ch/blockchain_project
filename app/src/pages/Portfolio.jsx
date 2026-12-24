import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Coins,
  Download,
  HandCoins,
  LayoutGrid,
  List,
  PiggyBank,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import env from '@/config/env.js';
import { useWallet } from '@/hooks/useWallet.js';
import { usePortfolio } from '@/hooks/usePortfolio.js';
import { useIncomeSummary } from '@/hooks/useIncome.js';
import { useRevenueAnalytics } from '@/hooks/useRevenueAnalytics.js';
import {
  formatCurrency,
  formatEthAmount,
  formatNumber,
  formatPercent,
  formatTokenAmount,
  getErrorMessage,
  multiplyRaw,
  propertyService,
  rawToNumber,
} from '@/services';
import { downloadCsv } from '@/lib/csv.js';
import { DATA_COLORS } from '@/lib/analytics.js';
import { useToast } from '@/context/ToastContext.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { Card } from '@/components/ui/Card.jsx';
import { StatCard } from '@/components/ui/StatCard.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { ErrorState } from '@/components/ui/ErrorState.jsx';
import { WalletGuard } from '@/components/wallet/WalletGuard.jsx';
import { ContractPausedBanner } from '@/components/ui/ContractPausedBanner.jsx';
import { SellSharesModal } from '@/components/business/SellSharesModal.jsx';
import { HoldingCard, HoldingRow, HoldingRowSkeleton } from '@/components/business/HoldingRow.jsx';
import { PortfolioPerformanceChart } from '@/components/portfolio/PortfolioPerformanceChart.jsx';
import { EmptyPortfolioIllustration } from '@/components/illustrations/Illustrations.jsx';

const SORT_OPTIONS = [
  { value: 'value-desc', label: 'Valeur décroissante' },
  { value: 'pending-desc', label: 'Revenus en attente' },
  { value: 'yield-desc', label: 'Rendement indicatif' },
  { value: 'name-asc', label: 'Nom du bien (A → Z)' },
];

const VIEW_OPTIONS = [
  { value: 'cards', label: 'Cartes', icon: LayoutGrid },
  { value: 'table', label: 'Tableau', icon: List },
];

const toBigIntSafe = (value) => {
  try {
    return BigInt(value ?? '0');
  } catch {
    return 0n;
  }
};

/** Montant CSV sans séparateur de milliers (décimales françaises, séparateur « ; »). */
const csvAmount = (raw) =>
  formatTokenAmount(raw, env.paymentTokenDecimals, {
    useGrouping: false,
    maximumFractionDigits: 2,
  });

const csvNumber = (value) =>
  new Intl.NumberFormat('fr-FR', { useGrouping: false, maximumFractionDigits: 2 }).format(
    Number(value) || 0,
  );

/** Contenu du portefeuille (wallet connecté via WalletGuard). */
function PortfolioContent() {
  const wallet = useWallet();
  const toast = useToast();
  const portfolio = usePortfolio(wallet.data.address);
  const summary = useIncomeSummary(wallet.data.address, portfolio.data || []);
  const { data: distributions } = useRevenueAnalytics(wallet.data.address, portfolio.data || []);
  const [view, setView] = useState('cards');
  const [sort, setSort] = useState('value-desc');
  const [sellTarget, setSellTarget] = useState(null);
  const [myListings, setMyListings] = useState([]);
  const [listingsLoading, setListingsLoading] = useState(false);

  const holdings = portfolio.data || [];
  const propertyIdsKey = holdings.map((holding) => holding.property.propertyId).join(',');

  const loadMyListings = useCallback(async () => {
    const ids = propertyIdsKey ? propertyIdsKey.split(',') : [];
    if (ids.length === 0) {
      setMyListings([]);
      return;
    }
    setListingsLoading(true);
    try {
      const groups = await Promise.all(
        ids.map((id) => propertyService.getListings(id).catch(() => [])),
      );
      setMyListings(groups.flat().filter((listing) => listing.isMine));
    } finally {
      setListingsLoading(false);
    }
    // propertyIdsKey résume les biens détenus (évite les rechargements inutiles).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyIdsKey]);

  useEffect(() => {
    loadMyListings();
  }, [loadMyListings]);

  const titleByPropertyId = useMemo(
    () =>
      new Map(
        holdings.map((holding) => [
          String(holding.property.propertyId),
          holding.property.title,
        ]),
      ),
    [holdings],
  );

  const handleCancelListing = async (listing) => {
    try {
      await propertyService.cancelListing(listing.listingId);
      toast.success(
        'Annonce annulée',
        `L'annonce #${listing.listingId} a été retirée du marché.`,
      );
      await loadMyListings();
    } catch (caught) {
      toast.error('Annulation impossible', getErrorMessage(caught));
    }
  };

  const claimableById = useMemo(() => {
    const map = new Map();
    (summary.data.claimableByProperty || []).forEach((entry) => {
      map.set(String(entry.propertyId), entry);
    });
    return map;
  }, [summary.data]);

  const claimedByProperty = useMemo(() => {
    const map = new Map();
    (distributions || []).forEach((distribution) => {
      if (!distribution.hasClaimed) return;
      const id = String(distribution.propertyId);
      map.set(
        id,
        (map.get(id) || 0) + rawToNumber(distribution.myClaimed, env.paymentTokenDecimals),
      );
    });
    return map;
  }, [distributions]);

  const totalValueRaw = useMemo(
    () =>
      holdings
        .reduce(
          (total, holding) =>
            total + toBigIntSafe(multiplyRaw(holding.property.pricePerToken, holding.balance)),
          0n,
        )
        .toString(),
    [holdings],
  );

  const sortedHoldings = useMemo(() => {
    const enriched = holdings.map((holding, index) => {
      const id = String(holding.property.propertyId);
      const entry = claimableById.get(id);
      return {
        ...holding,
        claimableRaw: entry?.claimableRaw || '0',
        pendingCount: entry?.pendingCount || 0,
        valueRaw: multiplyRaw(holding.property.pricePerToken, holding.balance),
        color: DATA_COLORS[index % DATA_COLORS.length],
      };
    });
    switch (sort) {
      case 'pending-desc':
        return enriched.sort((a, b) => Number(toBigIntSafe(b.claimableRaw) - toBigIntSafe(a.claimableRaw)));
      case 'yield-desc':
        return enriched.sort(
          (a, b) => (b.property.expectedYieldPercent || 0) - (a.property.expectedYieldPercent || 0),
        );
      case 'name-asc':
        return enriched.sort((a, b) => a.property.title.localeCompare(b.property.title, 'fr'));
      default:
        return enriched.sort((a, b) => Number(toBigIntSafe(b.valueRaw) - toBigIntSafe(a.valueRaw)));
    }
  }, [holdings, claimableById, sort]);

  const performanceData = useMemo(
    () =>
      sortedHoldings.map((holding) => ({
        propertyId: String(holding.property.propertyId),
        title: holding.property.title,
        value: rawToNumber(holding.valueRaw, env.paymentTokenDecimals),
        claimed: claimedByProperty.get(String(holding.property.propertyId)) || 0,
        ownershipPercent: holding.ownershipPercent || 0,
        color: holding.color,
      })),
    [sortedHoldings, claimedByProperty],
  );

  const handleClaimed = async () => {
    await Promise.all([portfolio.refetch(), summary.refetch(), wallet.refreshBalance()]);
  };

  const retryAll = () => {
    portfolio.refetch();
    summary.refetch();
    wallet.refreshBalance();
  };

  const exportCsv = () => {
    const columns = [
      { label: 'Bien' },
      { label: 'Localisation' },
      { label: 'Type' },
      { label: 'Parts détenues' },
      { label: `Prix par part (ETH)` },
      { label: `Valeur (ETH)` },
      { label: 'Détention (%)' },
      { label: `À réclamer (${env.paymentTokenSymbol})` },
      { label: `Revenus perçus (${env.paymentTokenSymbol})` },
    ];
    const rows = sortedHoldings.map((holding) => [
      holding.property.title,
      holding.property.location,
      holding.property.propertyType || '',
      holding.balance,
      csvAmount(holding.property.pricePerToken),
      csvAmount(holding.valueRaw),
      formatPercent(holding.ownershipPercent || 0, 2).replace('\u202F', ''),
      csvAmount(holding.claimableRaw),
      csvNumber(claimedByProperty.get(String(holding.property.propertyId)) || 0),
    ]);
    downloadCsv(`valorim-portefeuille-${new Date().toISOString().slice(0, 10)}`, columns, rows);
    toast.success('Export CSV', `${rows.length} ligne${rows.length > 1 ? 's' : ''} exportée${rows.length > 1 ? 's' : ''}.`);
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Portefeuille</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Mes investissements
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
            Toutes vos parts détenues, leur valeur et les loyers qui vous attendent, au même endroit.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" leftIcon={RefreshCw} onClick={retryAll}>
            Actualiser
          </Button>
          <Button variant="secondary" leftIcon={Download} onClick={exportCsv} disabled={holdings.length === 0}>
            Exporter CSV
          </Button>
          <Button to="/dashboard" leftIcon={PiggyBank}>
            Tableau de bord
          </Button>
        </div>
      </header>

      <ContractPausedBanner className="mt-6" />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Valeur totale"
          value={portfolio.isLoading ? '…' : formatEthAmount(totalValueRaw)}
          icon={PiggyBank}
          accent="emerald"
          hint={`Valeur au prix d’achat · ${holdings.length} bien${holdings.length > 1 ? 's' : ''}`}
          loading={portfolio.isLoading}
        />
        <StatCard
          label="Revenus en attente"
          value={formatCurrency(summary.data.totalClaimableRaw)}
          icon={HandCoins}
          accent="gold"
          hint={`${summary.data.pendingCount} distribution${summary.data.pendingCount > 1 ? 's' : ''} à réclamer`}
          loading={summary.isLoading}
        />
        <StatCard
          label="Revenus déjà perçus"
          value={formatCurrency(summary.data.totalClaimedRaw)}
          icon={Coins}
          accent="indigo"
          hint="Cumul depuis votre arrivée"
          loading={summary.isLoading}
        />
        <StatCard
          label="Solde du wallet"
          value={
            wallet.data.tokenBalanceRaw !== null
              ? formatCurrency(wallet.data.tokenBalanceRaw)
              : 'Indisponible'
          }
          icon={Wallet}
          accent="navy"
          hint="Token de paiement disponible"
          loading={wallet.isLoading}
        />
      </div>

      {portfolio.error ? (
        <ErrorState
          className="mt-8"
          title="Impossible de charger votre portefeuille"
          error={portfolio.error}
          onRetry={retryAll}
        />
      ) : !portfolio.isLoading && holdings.length === 0 ? (
        <EmptyState
          className="mt-8"
          illustration={<EmptyPortfolioIllustration />}
          title="Votre portefeuille est encore vide"
          description="Achetez vos premières parts pour percevoir des loyers et suivre la valorisation de vos biens ici."
          action={
            <Button to="/marketplace" rightIcon={ArrowRight}>
              Explorer la marketplace
            </Button>
          }
        />
      ) : (
        <>
          {summary.error ? (
            <ErrorState
              className="mt-8"
              compact
              title="Revenus indisponibles"
              error={summary.error}
              onRetry={() => summary.refetch()}
            />
          ) : null}

          <Card className="mt-8 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-ink">Performance par bien</h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Valeur détenue ou loyers perçus, bien par bien.
                </p>
              </div>
              <span className="amount text-sm font-semibold text-brand-emerald-700 dark:text-brand-emerald-300">
                {formatCurrency(summary.data.totalClaimedRaw)} perçus
              </span>
            </div>
            <PortfolioPerformanceChart
              className="mt-4"
              data={performanceData}
              isLoading={portfolio.isLoading}
            />
          </Card>

          <section className="mt-8" aria-labelledby="holdings-title">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="holdings-title" className="font-display text-2xl font-bold text-ink">
                  Mes biens
                </h2>
                <p className="mt-0.5 text-sm text-ink-muted">
                  {formatNumber(holdings.length)} position{holdings.length > 1 ? 's' : ''} · {formatNumber(holdings.reduce((total, holding) => total + Number(holding.balance || 0), 0))} parts
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="portfolio-sort" className="sr-only">Trier le portefeuille</label>
                <select
                  id="portfolio-sort"
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  className="field-input h-10 w-auto min-w-[13rem] py-0 text-sm"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <div
                  className="flex items-center gap-0.5 rounded-full border border-line/70 bg-subtle/80 p-1"
                  role="group"
                  aria-label="Mode d'affichage du portefeuille"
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
                        className={
                          active
                            ? 'inline-flex h-8 items-center gap-1.5 rounded-full bg-raised px-2.5 text-xs font-semibold text-ink shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald'
                            : 'inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald'
                        }
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {view === 'table' ? (
              <Card className="mt-4 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[880px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-subtle/60">
                        {['Bien', 'Parts détenues', 'Détention', 'Valeur', 'À réclamer', 'Actions'].map((header) => (
                          <th
                            key={header}
                            scope="col"
                            className="whitespace-nowrap px-4 py-3 text-left text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {portfolio.isLoading
                        ? Array.from({ length: 4 }).map((_, index) => <HoldingRowSkeleton key={index} />)
                        : sortedHoldings.map((holding) => (
                            <HoldingRow
                              key={holding.property.propertyId}
                              holding={holding}
                              claimableRaw={holding.claimableRaw}
                              pendingCount={holding.pendingCount}
                              onClaimed={handleClaimed}
                              onSell={() => setSellTarget(holding)}
                            />
                          ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {portfolio.isLoading
                  ? Array.from({ length: 6 }).map((_, index) => (
                      <Card key={index} className="p-4">
                        <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
                        <Skeleton className="mt-4 h-5 w-2/3" />
                        <Skeleton className="mt-2 h-3 w-1/2" />
                        <div className="mt-4 grid grid-cols-2 gap-3">
                          {Array.from({ length: 4 }).map((__, cell) => (
                            <Skeleton key={cell} className="h-14 rounded-xl" />
                          ))}
                        </div>
                      </Card>
                    ))
                  : sortedHoldings.map((holding) => (
                      <HoldingCard
                        key={holding.property.propertyId}
                        holding={holding}
                        claimableRaw={holding.claimableRaw}
                        pendingCount={holding.pendingCount}
                        onClaimed={handleClaimed}
                        onSell={() => setSellTarget(holding)}
                      />
                    ))}
              </div>
            )}
          </section>

          <Card className="mt-8 p-5 sm:p-6">
            <div>
              <h2 className="font-display text-xl font-bold text-ink">Mes annonces</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Vos parts en vente sur le marché secondaire.
              </p>
            </div>
            {listingsLoading ? (
              <p className="mt-4 text-sm text-ink-muted">Chargement des annonces…</p>
            ) : myListings.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">
                Aucune annonce active. Utilisez « Revendre » sur une position pour en créer une.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-line/70">
                {myListings.map((listing) => (
                  <li
                    key={listing.listingId}
                    className="flex flex-col gap-3 py-3.5 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {titleByPropertyId.get(String(listing.propertyId)) ||
                          `Bien #${listing.propertyId}`}
                      </p>
                      <p className="text-xs text-ink-muted">
                        Annonce #{listing.listingId} · {formatNumber(listing.quantity)} parts ·{' '}
                        {formatEthAmount(listing.pricePerShareWei)}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="xs"
                      onClick={() => handleCancelListing(listing)}
                    >
                      Annuler
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <SellSharesModal
            open={Boolean(sellTarget)}
            holding={sellTarget}
            onClose={() => setSellTarget(null)}
            onListed={() => {
              portfolio.refetch();
              loadMyListings();
            }}
          />
        </>
      )}
    </div>
  );
}

/** Portefeuille de l'investisseur (protégé par WalletGuard). */
export function Portfolio() {
  return (
    <WalletGuard
      title="Connectez votre wallet pour voir vos investissements"
      description="Vos parts, vos revenus et votre solde sont rattachés à votre adresse : connectez votre wallet pour ouvrir votre portefeuille."
    >
      <PortfolioContent />
    </WalletGuard>
  );
}

export default Portfolio;

