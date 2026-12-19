import { useMemo } from 'react';
import {
  ArrowRight,
  Coins,
  HandCoins,
  LayoutDashboard,
  PiggyBank,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { useWallet } from '@/hooks/useWallet.js';
import { usePortfolio } from '@/hooks/usePortfolio.js';
import { useIncomeSummary } from '@/hooks/useIncome.js';
import { formatCurrency, multiplyRaw } from '@/services';
import { Card } from '@/components/ui/Card.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { StatCard } from '@/components/ui/StatCard.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { ErrorState } from '@/components/ui/ErrorState.jsx';
import { WalletGuard } from '@/components/wallet/WalletGuard.jsx';
import {
  HoldingCard,
  HoldingRow,
  HoldingRowSkeleton,
} from '@/components/business/HoldingRow.jsx';
import { EmptyPortfolioIllustration } from '@/components/illustrations/Illustrations.jsx';

const toBigIntSafe = (value) => {
  try {
    return BigInt(value ?? '0');
  } catch {
    return 0n;
  }
};

/** Contenu du portefeuille (réservé aux wallets connectés via WalletGuard). */
function PortfolioContent() {
  const wallet = useWallet();
  const portfolio = usePortfolio(wallet.data.address);
  const summary = useIncomeSummary(wallet.data.address, portfolio.data || []);

  const holdings = portfolio.data || [];

  const claimableById = useMemo(() => {
    const map = new Map();
    (summary.data.claimableByProperty || []).forEach((entry) => {
      map.set(String(entry.propertyId), entry);
    });
    return map;
  }, [summary.data]);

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

  const handleClaimed = async () => {
    await Promise.all([portfolio.refetch(), summary.refetch(), wallet.refreshBalance()]);
  };

  const retryAll = () => {
    portfolio.refetch();
    summary.refetch();
    wallet.refreshBalance();
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Portefeuille</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Mes investissements
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
            Toutes vos parts détenues, leur valeur et les loyers qui vous attendent, au même
            endroit.
          </p>
        </div>
        <Button to="/dashboard" variant="secondary" leftIcon={LayoutDashboard} className="shrink-0">
          Tableau de bord
        </Button>
      </header>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Valeur totale"
          value={portfolio.isLoading ? '…' : formatCurrency(totalValueRaw)}
          icon={PiggyBank}
          accent="emerald"
          hint={`${holdings.length} bien${holdings.length > 1 ? 's' : ''} en portefeuille`}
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
          accent="navy"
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
          accent="amber"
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
            <Button to="/marketplace" leftIcon={ArrowRight}>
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

          <Card className="mt-8 hidden overflow-hidden lg:block">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">Mes biens</h2>
                <p className="mt-0.5 text-sm text-ink-muted">
                  Détail des parts détenues et des revenus par bien.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={RefreshCw}
                onClick={retryAll}
                disabled={portfolio.isRefetching || summary.isRefetching}
              >
                Actualiser
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-sm">
                <thead>
                  <tr className="bg-subtle/70">
                    {['Bien', 'Parts détenues', 'Détention', 'Valeur', 'À réclamer', 'Actions'].map(
                      (header) => (
                        <th
                          key={header}
                          scope="col"
                          className="whitespace-nowrap px-4 py-3 text-left text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle"
                        >
                          {header}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {portfolio.isLoading
                    ? Array.from({ length: 4 }).map((_, index) => (
                        <HoldingRowSkeleton key={index} />
                      ))
                    : holdings.map((holding) => {
                        const entry = claimableById.get(String(holding.property.propertyId));
                        return (
                          <HoldingRow
                            key={holding.property.propertyId}
                            holding={holding}
                            claimableRaw={entry?.claimableRaw || '0'}
                            pendingCount={entry?.pendingCount || 0}
                            onClaimed={handleClaimed}
                          />
                        );
                      })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="mt-8 space-y-4 lg:hidden">
            {portfolio.isLoading
              ? Array.from({ length: 3 }).map((_, index) => (
                  <Card key={index} className="p-4">
                    <Skeleton className="aspect-[16/9] w-full rounded-xl" />
                    <Skeleton className="mt-4 h-5 w-2/3" />
                    <Skeleton className="mt-2 h-3 w-1/2" />
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      {Array.from({ length: 4 }).map((__, cell) => (
                        <Skeleton key={cell} className="h-14 rounded-xl" />
                      ))}
                    </div>
                  </Card>
                ))
              : holdings.map((holding) => {
                  const entry = claimableById.get(String(holding.property.propertyId));
                  return (
                    <HoldingCard
                      key={holding.property.propertyId}
                      holding={holding}
                      claimableRaw={entry?.claimableRaw || '0'}
                      pendingCount={entry?.pendingCount || 0}
                      onClaimed={handleClaimed}
                    />
                  );
                })}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Portefeuille de l'investisseur (protégé par WalletGuard).
 */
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
