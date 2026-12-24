import { useMemo } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  HandCoins,
  RefreshCw,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useWallet } from '@/hooks/useWallet.js';
import { usePortfolio } from '@/hooks/usePortfolio.js';
import { useIncomeSummary } from '@/hooks/useIncome.js';
import { useRevenueAnalytics } from '@/hooks/useRevenueAnalytics.js';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  multiplyRaw,
  shortenAddress,
} from '@/services';
import {
  buildDistributionHeatmap,
  buildMonthlyByProperty,
  buildYieldComparison,
  sumClaimedSince,
  toTokenNumber,
} from '@/lib/analytics.js';
import { Badge } from '@/components/ui/Badge.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { Card, CardHeader } from '@/components/ui/Card.jsx';
import { StatCard } from '@/components/ui/StatCard.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { ErrorState } from '@/components/ui/ErrorState.jsx';
import { WalletGuard } from '@/components/wallet/WalletGuard.jsx';
import { ContractPausedBanner } from '@/components/ui/ContractPausedBanner.jsx';
import { PortfolioHeroCard } from '@/components/dashboard/PortfolioHeroCard.jsx';
import { MonthlyRevenueChart } from '@/components/dashboard/MonthlyRevenueChart.jsx';
import { AllocationViews } from '@/components/dashboard/AllocationViews.jsx';
import { DistributionHeatmap } from '@/components/dashboard/DistributionHeatmap.jsx';
import { ClaimableIncomeCard } from '@/components/dashboard/ClaimableIncomeCard.jsx';
import { ActivityTimeline } from '@/components/dashboard/ActivityTimeline.jsx';
import { EmptyPortfolioIllustration } from '@/components/illustrations/Illustrations.jsx';

const DONUT_COLORS = ['#10B981', '#6366F1', '#C9A227', '#0EA5E9', '#8B5CF6', '#F59E0B'];

/** Contenu du tableau de bord (wallet connecté requis via WalletGuard). */
function DashboardContent() {
  const wallet = useWallet();
  const portfolio = usePortfolio(wallet.data.address);
  const summary = useIncomeSummary(wallet.data.address, portfolio.data || []);
  const { data: distributions, isLoading: analyticsLoading, error: analyticsError, refetch: refetchAnalytics } =
    useRevenueAnalytics(wallet.data.address, portfolio.data || []);

  const holdings = portfolio.data || [];
  const summaryData = summary.data;

  const totalValueRaw = useMemo(
    () =>
      holdings
        .reduce(
          (total, holding) =>
            total + BigInt(multiplyRaw(holding.property.pricePerToken, holding.balance)),
          0n,
        )
        .toString(),
    [holdings],
  );

  const totalParts = useMemo(
    () => holdings.reduce((total, holding) => total + Number(holding.balance || 0), 0),
    [holdings],
  );

  const weightedYield = useMemo(() => {
    let value = 0;
    let weighted = 0;
    holdings.forEach((holding) => {
      const holdingValue = toTokenNumber(multiplyRaw(holding.property.pricePerToken, holding.balance));
      const yieldPercent = Number(holding.property.expectedYieldPercent) || 0;
      value += holdingValue;
      weighted += holdingValue * yieldPercent;
    });
    return value > 0 ? weighted / value : 0;
  }, [holdings]);

  const allocationData = useMemo(
    () =>
      holdings.map((holding, index) => ({
        propertyId: String(holding.property.propertyId),
        name: holding.property.title,
        value: toTokenNumber(multiplyRaw(holding.property.pricePerToken, holding.balance)),
        color: DONUT_COLORS[index % DONUT_COLORS.length],
      })),
    [holdings],
  );

  const monthly = useMemo(() => buildMonthlyByProperty(distributions), [distributions]);
  const heatmap = useMemo(() => buildDistributionHeatmap(distributions), [distributions]);
  const yields = useMemo(() => buildYieldComparison(holdings), [holdings]);
  const claimedRate = useMemo(() => {
    const totals = (Array.isArray(distributions) ? distributions : []).reduce(
      (acc, distribution) => {
        try {
          acc.distributed += BigInt(distribution?.totalAmount ?? '0');
          acc.claimed += BigInt(distribution?.totalClaimed ?? '0');
        } catch {
          /* montant inattendu : ignoré */
        }
        return acc;
      },
      { distributed: 0n, claimed: 0n },
    );
    if (totals.distributed <= 0n) return 0;
    return Number((totals.claimed * 10000n) / totals.distributed) / 100;
  }, [distributions]);
  const income30d = useMemo(() => sumClaimedSince(distributions, 30), [distributions]);

  const refetchAll = async () => {
    await Promise.all([
      portfolio.refetch(),
      summary.refetch(),
      wallet.refreshBalance(),
      refetchAnalytics(),
    ]);
  };

  const isEmpty = !portfolio.isLoading && !portfolio.error && holdings.length === 0;

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Tableau de bord</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Votre patrimoine en un coup d'œil
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
            <Wallet className="h-4 w-4 text-brand-emerald-600 dark:text-brand-emerald-400" aria-hidden="true" />
            Connecté avec {shortenAddress(wallet.data.address)}
            {wallet.data.network ? (
              <Badge variant={wallet.data.isCorrectNetwork ? 'emerald' : 'warning'} size="sm" dot>
                {wallet.data.network.name}
              </Badge>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" leftIcon={RefreshCw} onClick={refetchAll}>
            Actualiser
          </Button>
          <Button to="/marketplace" rightIcon={ArrowRight}>
            Investir
          </Button>
        </div>
      </header>

      <ContractPausedBanner className="mt-5" />

      {portfolio.error ? (
        <ErrorState
          className="mt-8"
          title="Impossible de charger votre tableau de bord"
          error={portfolio.error}
          onRetry={refetchAll}
        />
      ) : isEmpty ? (
        <EmptyState
          className="mt-8"
          illustration={<EmptyPortfolioIllustration />}
          title="Commencez votre parcours d'investisseur"
          description="Vous ne détenez encore aucune part. Découvrez les biens disponibles et faites votre premier investissement dès aujourd'hui."
          action={
            <Button to="/marketplace" leftIcon={ArrowRight}>
              Explorer la marketplace
            </Button>
          }
        />
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
          <PortfolioHeroCard
            className="md:col-span-2 lg:col-span-8"
            totalValueRaw={totalValueRaw}
            investedRaw={totalValueRaw}
            pendingRaw={summaryData.totalClaimableRaw}
            claimedRaw={summaryData.totalClaimedRaw}
            income30d={income30d}
            spark={monthly.buckets.map((bucket) => bucket.total)}
            holdingsCount={holdings.length}
            isLoading={portfolio.isLoading}
          />

          <div className="grid gap-4 sm:grid-cols-2 md:col-span-2 lg:col-span-4 lg:grid-cols-2">
            <StatCard
              label="Revenus en attente"
              value={formatCurrency(summaryData.totalClaimableRaw)}
              icon={HandCoins}
              accent="gold"
              hint="Loyers distribués, non réclamés"
              spark={monthly.buckets.map((bucket) => bucket.pending)}
              trend={
                summaryData.pendingCount > 0
                  ? { label: `${formatNumber(summaryData.pendingCount)} distribution${summaryData.pendingCount > 1 ? 's' : ''}`, tone: 'warning' }
                  : { label: 'Tout est réclamé', tone: 'positive' }
              }
              loading={summary.isLoading}
            />
            <StatCard
              label="Rendement moyen"
              value={formatPercent(weightedYield, 2)}
              icon={TrendingUp}
              accent="indigo"
              hint="Pondéré par la valeur détenue"
              spark={yields.map((row) => row.value)}
              trend={{ label: `${holdings.length} positions`, tone: 'neutral' }}
              loading={portfolio.isLoading}
            />
            <StatCard
              label="Taux de loyers réclamés"
              value={formatPercent(claimedRate, 1)}
              icon={CheckCircle2}
              accent="emerald"
              hint="Part des revenus distribués déjà réclamés"
              trend={{
                label: `${formatNumber((distributions || []).length)} distributions`,
                tone: 'neutral',
              }}
              loading={analyticsLoading}
            />
            <StatCard
              label="Biens en portefeuille"
              value={formatNumber(holdings.length)}
              icon={Building2}
              accent="navy"
              hint={`${formatNumber(totalParts)} parts détenues`}
              trend={{ label: 'Immobilier fractionné', tone: 'neutral' }}
              loading={portfolio.isLoading}
            />
          </div>

          {analyticsError ? (
            <ErrorState
              compact
              className="md:col-span-2 lg:col-span-12"
              title="Analyse des revenus indisponible"
              error={analyticsError}
              onRetry={() => refetchAnalytics()}
            />
          ) : null}

          <Card className="p-5 sm:p-6 md:col-span-2 lg:col-span-7">
            <CardHeader
              title="Revenus mensuels"
              description="Loyers perçus par bien, empilés mois par mois."
              action={<Badge variant="indigo">12 mois</Badge>}
            />
            <MonthlyRevenueChart
              className="mt-4"
              buckets={monthly.buckets}
              properties={monthly.properties}
              average={monthly.average}
              isLoading={analyticsLoading}
            />
          </Card>

          <Card className="p-5 sm:p-6 md:col-span-2 lg:col-span-5">
            <CardHeader title="Répartition" description="Anneau ou treemap, cliquable vers le bien." />
            <AllocationViews
              className="mt-4"
              data={allocationData}
              totalRaw={totalValueRaw}
              isLoading={portfolio.isLoading}
            />
          </Card>

          <Card className="p-5 sm:p-6 md:col-span-2 lg:col-span-12">
            <CardHeader
              title="Calendrier des distributions"
              description="Intensité = montant reçu par jour, sur 12 mois."
            />
            <DistributionHeatmap className="mt-4" data={heatmap} isLoading={analyticsLoading} />
          </Card>

          <ClaimableIncomeCard
            className="md:col-span-2 lg:col-span-7"
            summaryData={summaryData}
            isSummaryLoading={summary.isLoading}
            summaryError={summary.error}
            onRefetchAll={refetchAll}
          />

          <Card className="p-5 sm:p-6 md:col-span-2 lg:col-span-5">
            <CardHeader
              title="Activité récente"
              description="Vos derniers mouvements de revenus."
              action={
                <Button to="/portfolio" variant="link" size="sm" rightIcon={ArrowRight}>
                  Portefeuille
                </Button>
              }
            />
            <ActivityTimeline className="mt-4" items={summaryData.activity} isLoading={summary.isLoading} />
          </Card>
        </div>
      )}
    </div>
  );
}

/** Tableau de bord de l'investisseur (protégé par WalletGuard). */
export function Dashboard() {
  return (
    <WalletGuard
      title="Connectez votre wallet pour voir votre tableau de bord"
      description="Synthèse de votre patrimoine, de vos revenus locatifs et de vos dernières opérations."
    >
      <DashboardContent />
    </WalletGuard>
  );
}

export default Dashboard;



