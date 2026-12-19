import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Coins,
  HandCoins,
  PiggyBank,
  RefreshCw,
  Sparkles,
  Wallet,
} from 'lucide-react';
import env from '@/config/env.js';
import { useWallet } from '@/hooks/useWallet.js';
import { usePortfolio } from '@/hooks/usePortfolio.js';
import { useIncomeSummary } from '@/hooks/useIncome.js';
import { useTransaction } from '@/hooks/useTransaction.js';
import { useToast } from '@/context/ToastContext.jsx';
import {
  ERROR_CODES,
  formatCurrency,
  formatNumber,
  getErrorMessage,
  incomeService,
  multiplyRaw,
  rawToNumber,
  shortenAddress,
} from '@/services';
import { Card, CardHeader } from '@/components/ui/Card.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { Badge } from '@/components/ui/Badge.jsx';
import { StatCard } from '@/components/ui/StatCard.jsx';
import { ProgressBar } from '@/components/ui/ProgressBar.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { ErrorState } from '@/components/ui/ErrorState.jsx';
import { WalletGuard } from '@/components/wallet/WalletGuard.jsx';
import { ClaimIncomeButton } from '@/components/business/ClaimIncomeButton.jsx';
import { IncomeChart } from '@/components/dashboard/IncomeChart.jsx';
import { AllocationDonut } from '@/components/dashboard/AllocationDonut.jsx';
import { ActivityList } from '@/components/dashboard/ActivityList.jsx';
import { TransactionStatus } from '@/components/transactions/TransactionStatus.jsx';
import {
  EmptyIncomeIllustration,
  EmptyPortfolioIllustration,
} from '@/components/illustrations/Illustrations.jsx';

const DONUT_COLORS = [
  '#10B981',
  '#0F2A4A',
  '#C9A227',
  '#3F6B9A',
  '#34D399',
  '#D4AE3D',
  '#638BB5',
  '#047857',
];

const toBigIntSafe = (value) => {
  try {
    return BigInt(value ?? '0');
  } catch {
    return 0n;
  }
};

/** Contenu du tableau de bord (wallet connecté requis via WalletGuard). */
function DashboardContent() {
  const wallet = useWallet();
  const toast = useToast();
  const portfolio = usePortfolio(wallet.data.address);
  const summary = useIncomeSummary(wallet.data.address, portfolio.data || []);
  const claimAllTx = useTransaction();
  const [claimProgress, setClaimProgress] = useState(null);

  const holdings = portfolio.data || [];
  const summaryData = summary.data;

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

  const totalParts = useMemo(
    () => holdings.reduce((total, holding) => total + Number(holding.balance || 0), 0),
    [holdings],
  );

  const allocationData = useMemo(
    () =>
      holdings.map((holding, index) => ({
        name: holding.property.title,
        value: rawToNumber(
          multiplyRaw(holding.property.pricePerToken, holding.balance),
          env.paymentTokenDecimals,
        ),
        color: DONUT_COLORS[index % DONUT_COLORS.length],
      })),
    [holdings],
  );

  const monthlyDelta = summaryData.currentMonthClaimed - summaryData.previousMonthClaimed;
  const claimableEntries = summaryData.claimableByProperty || [];
  const claimTotal =
    claimableEntries.reduce((total, entry) => total + Number(entry.pendingCount || 0), 0) ||
    claimableEntries.length;

  const refetchAll = async () => {
    await Promise.all([portfolio.refetch(), summary.refetch(), wallet.refreshBalance()]);
  };

  const handleClaimAll = async () => {
    if (claimAllTx.isBusy || claimableEntries.length === 0) return;
    claimAllTx.reset();
    setClaimProgress({ done: 0, total: claimTotal });

    let completed = 0;
    const outcome = await claimAllTx.execute(async ({ onSubmitted, onProgress }) => {
      let claimedRaw = 0n;
      const txHashes = [];
      for (const entry of claimableEntries) {
        const result = await incomeService.claimIncome(entry.propertyId, {
          onSubmitted,
          onProgress: (progress) => {
            const done = completed + Number(progress?.done || 0);
            const payload = { done, total: claimTotal, propertyTitle: entry.title };
            setClaimProgress(payload);
            onProgress(payload);
          },
        });
        completed += Number(entry.pendingCount || 1);
        const payload = { done: completed, total: claimTotal };
        setClaimProgress(payload);
        onProgress(payload);
        claimedRaw += toBigIntSafe(result?.claimedRaw);
        if (Array.isArray(result?.txHashes)) txHashes.push(...result.txHashes);
      }
      return { claimedRaw: claimedRaw.toString(), txHashes };
    });

    if (outcome.ok) {
      toast.success(
        'Revenus réclamés',
        `${formatCurrency(outcome.result?.claimedRaw || '0')} crédités sur votre wallet.`,
      );
    } else if (outcome.error?.code === ERROR_CODES.USER_REJECTED) {
      toast.info('Réclamation annulée', getErrorMessage(outcome.error));
    } else if (outcome.partial?.claimedRaw && outcome.partial.claimedRaw !== '0') {
      toast.warning(
        'Réclamation partielle',
        `${formatCurrency(outcome.partial.claimedRaw)} reçus. ${getErrorMessage(outcome.error)}`,
      );
    } else {
      toast.error('Réclamation impossible', getErrorMessage(outcome.error));
    }
    await refetchAll();
  };

  const isEmpty = !portfolio.isLoading && !portfolio.error && holdings.length === 0;

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Tableau de bord</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Votre patrimoine en un coup d'œil
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
            <Wallet className="h-4 w-4 text-brand-emerald-600 dark:text-brand-emerald-400" aria-hidden="true" />
            Connecté avec {shortenAddress(wallet.data.address)}
            {wallet.data.network ? (
              <Badge
                variant={wallet.data.isCorrectNetwork ? 'emerald' : 'warning'}
                size="sm"
                dot
              >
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

      {portfolio.error ? (
        <ErrorState
          className="mt-8"
          title="Impossible de charger votre tableau de bord"
          error={portfolio.error}
          onRetry={refetchAll}
        />
      ) : (
        <>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Valeur du portefeuille"
              value={portfolio.isLoading ? '…' : formatCurrency(totalValueRaw)}
              icon={PiggyBank}
              accent="emerald"
              hint={`${holdings.length} bien${holdings.length > 1 ? 's' : ''} · ${formatNumber(totalParts)} parts`}
              trend={{ label: 'Valorisation au prix d’achat', tone: 'neutral' }}
              loading={portfolio.isLoading}
            />
            <StatCard
              label="Revenus en attente"
              value={formatCurrency(summaryData.totalClaimableRaw)}
              icon={HandCoins}
              accent="gold"
              hint="Loyers distribués, non réclamés"
              trend={
                summaryData.pendingCount > 0
                  ? {
                      label: `${formatNumber(summaryData.pendingCount)} distribution${summaryData.pendingCount > 1 ? 's' : ''}`,
                      tone: 'warning',
                    }
                  : { label: 'Tout est réclamé', tone: 'positive' }
              }
              loading={summary.isLoading}
            />
            <StatCard
              label="Revenus déjà perçus"
              value={formatCurrency(summaryData.totalClaimedRaw)}
              icon={Coins}
              accent="navy"
              hint="Cumul des loyers reçus"
              trend={{
                label: `${monthlyDelta >= 0 ? '+' : ''}${formatNumber(monthlyDelta, {
                  maximumFractionDigits: 2,
                })} ${env.paymentTokenSymbol}`,
                tone: monthlyDelta >= 0 ? 'positive' : 'negative',
                caption: 'ce mois-ci',
              }}
              loading={summary.isLoading}
            />
            <StatCard
              label="Biens en portefeuille"
              value={formatNumber(holdings.length)}
              icon={Building2}
              accent="amber"
              hint="Diversification de vos actifs"
              trend={{ label: 'Immobilier fractionné', tone: 'neutral' }}
              loading={portfolio.isLoading}
            />
          </div>

          {isEmpty ? (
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
            <>
              <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                <Card className="p-5 sm:p-6">
                  <CardHeader
                    title="Revenus perçus"
                    description="Loyers crédités sur votre wallet, 6 derniers mois."
                    action={
                      <Badge variant="emerald" icon={Sparkles}>
                        {formatCurrency(summaryData.totalClaimedRaw)}
                      </Badge>
                    }
                  />
                  <div className="mt-4">
                    <IncomeChart data={summaryData.monthly} isLoading={summary.isLoading} />
                  </div>
                </Card>
                <Card className="p-5 sm:p-6">
                  <CardHeader
                    title="Répartition"
                    description="Valeur par bien détenu."
                  />
                  <div className="mt-4">
                    <AllocationDonut
                      data={allocationData}
                      totalRaw={totalValueRaw}
                      isLoading={portfolio.isLoading}
                    />
                  </div>
                </Card>
              </div>

              <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                <Card className="p-5 sm:p-6" aria-labelledby="claimable-title">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 id="claimable-title" className="font-display text-xl font-semibold text-ink">
                        Revenus à réclamer
                      </h2>
                      <p className="mt-1 text-sm text-ink-muted">
                        Un loyer en attente par bien distribué.
                      </p>
                    </div>
                    {claimableEntries.length > 0 ? (
                      <div className="text-right">
                        <p className="font-display text-xl font-semibold tabular-nums text-brand-emerald-700 dark:text-brand-emerald-300">
                          {formatCurrency(summaryData.totalClaimableRaw)}
                        </p>
                        <p className="text-2xs uppercase tracking-wide text-ink-subtle">disponible</p>
                      </div>
                    ) : null}
                  </div>

                  {summary.error ? (
                    <ErrorState
                      compact
                      className="mt-4"
                      title="Revenus indisponibles"
                      error={summary.error}
                      onRetry={() => summary.refetch()}
                    />
                  ) : summary.isLoading && claimableEntries.length === 0 ? (
                    <div className="mt-5 space-y-3" aria-hidden="true">
                      {Array.from({ length: 3 }).map((_, index) => (
                        <div key={index} className="flex items-center gap-3">
                          <Skeleton className="h-11 w-14 rounded-lg" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-1/2" />
                            <Skeleton className="h-3 w-1/3" />
                          </div>
                          <Skeleton className="h-8 w-24 rounded-lg" />
                        </div>
                      ))}
                    </div>
                  ) : claimableEntries.length === 0 ? (
                    <div className="mt-4">
                      <EmptyState
                        compact
                        illustration={<EmptyIncomeIllustration />}
                        title="Aucun revenu à réclamer"
                        description="Vos loyers sont à jour. Les prochaines distributions apparaîtront ici."
                      />
                    </div>
                  ) : (
                    <>
                      <ul className="mt-4 divide-y divide-line">
                        {claimableEntries.map((entry) => (
                          <li
                            key={entry.propertyId}
                            className="flex flex-col gap-3 py-3.5 first:pt-0 sm:flex-row sm:items-center"
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                              {entry.property?.imageUrl ? (
                                <img
                                  src={entry.property.imageUrl}
                                  alt=""
                                  loading="lazy"
                                  className="h-11 w-14 shrink-0 rounded-lg object-cover"
                                />
                              ) : (
                                <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg bg-subtle text-ink-subtle">
                                  <Building2 className="h-5 w-5" aria-hidden="true" />
                                </span>
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-ink">{entry.title}</p>
                                <p className="text-xs text-ink-muted">
                                  {entry.pendingCount} distribution{entry.pendingCount > 1 ? 's' : ''}{' '}
                                  en attente
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-3 pl-[68px] sm:justify-end sm:pl-0">
                              <p className="text-sm font-semibold tabular-nums text-ink">
                                {formatCurrency(entry.claimableRaw)}
                              </p>
                              <ClaimIncomeButton
                                propertyId={entry.propertyId}
                                onClaimed={refetchAll}
                                size="sm"
                                variant="secondary"
                                label="Réclamer"
                              />
                            </div>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-4 space-y-3 rounded-xl border border-line bg-subtle/50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-sm font-medium text-ink">
                            Tout réclamer ({formatNumber(claimTotal)} transaction
                            {claimTotal > 1 ? 's' : ''})
                          </p>
                          <Button
                            variant="accent"
                            size="sm"
                            leftIcon={HandCoins}
                            loading={claimAllTx.isBusy}
                            loadingText="Réclamation…"
                            onClick={handleClaimAll}
                          >
                            Tout réclamer
                          </Button>
                        </div>
                        {claimProgress ? (
                          <ProgressBar
                            value={(Number(claimProgress.done) / Math.max(1, Number(claimProgress.total))) * 100}
                            tone="emerald"
                            label="Progression de la réclamation globale"
                          />
                        ) : null}
                        {claimAllTx.status !== 'idle' ? (
                          <TransactionStatus
                            compact
                            status={claimAllTx.status}
                            error={claimAllTx.error}
                            txHash={claimAllTx.txHash}
                            txHashes={claimAllTx.txHashes}
                            progress={claimAllTx.progress || claimProgress}
                            onRetry={handleClaimAll}
                            awaitingTitle="Confirmez les réclamations dans votre wallet"
                            pendingTitle="Réclamations en cours"
                            successTitle="Tous vos loyers sont réclamés"
                            progressLabel="Distributions réclamées"
                          />
                        ) : null}
                      </div>
                    </>
                  )}
                </Card>

                <Card className="p-5 sm:p-6">
                  <CardHeader
                    title="Activité récente"
                    description="Vos derniers mouvements de revenus."
                    action={
                      <Button to="/portfolio" variant="link" size="sm" rightIcon={ArrowRight}>
                        Portefeuille
                      </Button>
                    }
                  />
                  <div className="mt-4">
                    <ActivityList items={summaryData.activity} isLoading={summary.isLoading} />
                  </div>
                </Card>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Tableau de bord de l'investisseur (protégé par WalletGuard).
 */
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


