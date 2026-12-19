import { useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  FileStack,
  HandCoins,
  History,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useAsync } from '@/hooks/useAsync.js';
import { useTransaction } from '@/hooks/useTransaction.js';
import { useWallet } from '@/hooks/useWallet.js';
import { useToast } from '@/context/ToastContext.jsx';
import {
  ERROR_CODES,
  formatCurrency,
  formatDate,
  formatNumber,
  formatPercent,
  getErrorMessage,
  incomeService,
  propertyService,
  ratioPercent,
} from '@/services';
import { Card } from '@/components/ui/Card.jsx';
import { Badge } from '@/components/ui/Badge.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { DataTable } from '@/components/ui/DataTable.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { ErrorState } from '@/components/ui/ErrorState.jsx';
import { ProgressBar } from '@/components/ui/ProgressBar.jsx';
import { SafeImage } from '@/components/ui/SafeImage.jsx';
import { WalletGuard } from '@/components/wallet/WalletGuard.jsx';
import { CreatePropertyForm } from '@/components/business/CreatePropertyForm.jsx';
import { DepositIncomeForm } from '@/components/business/DepositIncomeForm.jsx';
import { TransactionStatusModal } from '@/components/transactions/TransactionStatus.jsx';
import {
  AccessDeniedIllustration,
  EmptyIncomeIllustration,
  EmptyMarketplaceIllustration,
} from '@/components/illustrations/Illustrations.jsx';

const toBigIntSafe = (value) => {
  try {
    return BigInt(value ?? '0');
  } catch {
    return 0n;
  }
};

/** Carte d'accès refusé (compte connecté sans rôle administrateur). */
function AccessDenied() {
  return (
    <div className="container-page py-12 sm:py-16">
      <Card className="mx-auto max-w-xl p-6 text-center shadow-card sm:p-8">
        <div className="mx-auto w-full max-w-[260px] select-none" aria-hidden="true">
          <AccessDeniedIllustration />
        </div>
        <Badge variant="warning" className="mt-5" icon={ShieldCheck}>
          Accès restreint
        </Badge>
        <h1 className="mt-3 font-display text-2xl font-semibold text-ink sm:text-3xl">
          Accès réservé aux administrateurs
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
          Votre wallet est connecté, mais il ne possède pas le rôle administrateur nécessaire pour
          gérer les biens et déposer des revenus.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/" variant="secondary">
            Retour à l'accueil
          </Button>
          <Button to="/marketplace">Explorer les biens</Button>
        </div>
      </Card>
    </div>
  );
}

/** Contenu de l'administration (wallet connecté et admin). */
function AdminContent() {
  const wallet = useWallet();
  const toast = useToast();
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishTarget, setPublishTarget] = useState(null);
  const publishTx = useTransaction();

  const propertiesAsync = useAsync(() => propertyService.getAdminProperties(), []);
  const distributionsAsync = useAsync(() => incomeService.getAllDistributions(), []);

  const adminProperties = propertiesAsync.data || [];
  const distributions = distributionsAsync.data || [];

  const titleById = new Map(
    adminProperties.map((property) => [String(property.propertyId), property.title]),
  );

  const handlePublish = async (property) => {
    if (!property || publishTx.isBusy) return;
    setPublishTarget(property);
    setPublishOpen(true);
    publishTx.reset();
    const outcome = await publishTx.execute(() =>
      propertyService.publishProperty(property.propertyId),
    );
    if (outcome.ok) {
      toast.success(
        'Bien publié',
        `« ${property.title} » est maintenant visible dans la marketplace.`,
      );
      propertiesAsync.refetch();
    } else if (outcome.error?.code === ERROR_CODES.USER_REJECTED) {
      toast.info('Publication annulée', getErrorMessage(outcome.error));
    } else {
      toast.error('Publication impossible', getErrorMessage(outcome.error));
    }
  };

  const closePublish = () => {
    if (publishTx.isBusy) return;
    setPublishOpen(false);
    publishTx.reset();
    setPublishTarget(null);
  };

  const refreshAll = () => {
    propertiesAsync.refetch();
    distributionsAsync.refetch();
    wallet.refetch();
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Administration</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Espace administrateur
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
            Gérez le catalogue de biens, publiez les nouvelles opportunités et distribuez les
            revenus locatifs aux investisseurs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="gold" icon={ShieldCheck}>
            Rôle administrateur
          </Badge>
          <Button variant="secondary" leftIcon={RefreshCw} onClick={refreshAll}>
            Actualiser
          </Button>
        </div>
      </header>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Card className="p-5 sm:p-6" aria-label="Créer un bien">
          <CreatePropertyForm
            onCreated={() => {
              propertiesAsync.refetch();
            }}
          />
        </Card>
        <Card className="p-5 sm:p-6" aria-label="Déposer des revenus">
          <DepositIncomeForm
            properties={adminProperties}
            isLoadingProperties={propertiesAsync.isLoading}
            onDeposited={() => {
              distributionsAsync.refetch();
              propertiesAsync.refetch();
              wallet.refreshBalance();
            }}
          />
        </Card>
      </div>

      {/* Biens de la plateforme */}
      <section className="mt-10" aria-labelledby="admin-properties-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-700 dark:bg-navy-400/10 dark:text-navy-200">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="admin-properties-title" className="font-display text-2xl font-semibold text-ink">
                Biens de la plateforme
              </h2>
              <p className="text-sm text-ink-muted">
                {adminProperties.length} bien{adminProperties.length > 1 ? 's' : ''} au total,
                publiés ou en brouillon.
              </p>
            </div>
          </div>
          <Badge variant="neutral" icon={Building2}>
            {formatNumber(adminProperties.filter((property) => property.isPublished).length)} publié
            {adminProperties.filter((property) => property.isPublished).length > 1 ? 's' : ''}
          </Badge>
        </div>

        <div className="mt-4">
          {propertiesAsync.error ? (
            <ErrorState
              title="Impossible de charger les biens"
              error={propertiesAsync.error}
              onRetry={() => propertiesAsync.refetch()}
            />
          ) : !propertiesAsync.isLoading && adminProperties.length === 0 ? (
            <EmptyState
              illustration={<EmptyMarketplaceIllustration />}
              title="Aucun bien pour le moment"
              description="Créez votre premier bien avec le formulaire ci-dessus : il apparaîtra ici en brouillon."
            />
          ) : (
            <DataTable
              rows={adminProperties}
              isLoading={propertiesAsync.isLoading}
              minWidth="min-w-[900px]"
              caption="Liste complète des biens de la plateforme"
              rowKey={(row) => row.propertyId}
              columns={[
                {
                  key: 'property',
                  header: 'Bien',
                  render: (row) => (
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={row.imageUrl}
                        alt=""
                        className="h-12 w-16 shrink-0 rounded-lg"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{row.title}</p>
                        <p className="truncate text-xs text-ink-muted">{row.location}</p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'type',
                  header: 'Type',
                  render: (row) => (
                    <span className="text-sm text-ink-muted">{row.propertyType || 'Autre'}</span>
                  ),
                },
                {
                  key: 'price',
                  header: 'Prix / part',
                  align: 'right',
                  render: (row) => (
                    <span className="whitespace-nowrap font-medium tabular-nums">
                      {formatCurrency(row.pricePerToken)}
                    </span>
                  ),
                },
                {
                  key: 'sold',
                  header: 'Parts vendues',
                  render: (row) => {
                    const percent = ratioPercent(row.soldTokens, row.totalTokens);
                    return (
                      <div className="min-w-[140px]">
                        <p className="text-xs font-medium tabular-nums text-ink">
                          {formatNumber(Number(row.soldTokens))} / {formatNumber(Number(row.totalTokens))}
                        </p>
                        <ProgressBar value={percent} size="sm" className="mt-1.5 w-32" label="Parts vendues" />
                      </div>
                    );
                  },
                },
                {
                  key: 'status',
                  header: 'Statut',
                  render: (row) =>
                    row.isPublished ? (
                      <Badge variant="emerald" icon={CheckCircle2}>
                        Publié
                      </Badge>
                    ) : (
                      <Badge variant="warning">Brouillon</Badge>
                    ),
                },
                {
                  key: 'createdAt',
                  header: 'Créé le',
                  render: (row) => (
                    <span className="whitespace-nowrap text-xs text-ink-muted">
                      {row.createdAt ? formatDate(row.createdAt) : '—'}
                    </span>
                  ),
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  align: 'right',
                  render: (row) => (
                    <div className="flex items-center justify-end gap-2">
                      {!row.isPublished ? (
                        <Button
                          size="xs"
                          variant="accent"
                          leftIcon={Send}
                          onClick={() => handlePublish(row)}
                          disabled={publishTx.isBusy}
                        >
                          Publier
                        </Button>
                      ) : null}
                      <Button
                        to={`/properties/${row.propertyId}`}
                        size="xs"
                        variant="ghost"
                        rightIcon={ArrowUpRight}
                      >
                        Voir
                      </Button>
                    </div>
                  ),
                },
              ]}
            />
          )}
        </div>
      </section>

      {/* Historique des dépôts de revenus */}
      <section className="mt-10" aria-labelledby="admin-distributions-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gold-50 text-brand-gold-700 dark:bg-brand-gold-500/10 dark:text-brand-gold-300">
              <History className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="admin-distributions-title"
                className="font-display text-2xl font-semibold text-ink"
              >
                Historique des dépôts
              </h2>
              <p className="text-sm text-ink-muted">
                Distributions de loyers créées, tous biens confondus.
              </p>
            </div>
          </div>
          <Badge variant="navy" icon={FileStack}>
            {formatNumber(distributions.length)} distribution{distributions.length > 1 ? 's' : ''}
          </Badge>
        </div>

        <div className="mt-4">
          {distributionsAsync.error ? (
            <ErrorState
              title="Impossible de charger l'historique"
              error={distributionsAsync.error}
              onRetry={() => distributionsAsync.refetch()}
            />
          ) : !distributionsAsync.isLoading && distributions.length === 0 ? (
            <EmptyState
              illustration={<EmptyIncomeIllustration />}
              title="Aucun dépôt de revenus"
              description="Dès que vous déposerez des loyers pour un bien, la distribution apparaîtra ici."
            />
          ) : (
            <DataTable
              rows={distributions}
              isLoading={distributionsAsync.isLoading}
              minWidth="min-w-[860px]"
              caption="Historique des distributions de loyers"
              rowKey={(row) => row.distributionId}
              columns={[
                {
                  key: 'date',
                  header: 'Date',
                  render: (row) => (
                    <span className="whitespace-nowrap text-sm">
                      {formatDate(row.timestamp, { withTime: true })}
                    </span>
                  ),
                },
                {
                  key: 'property',
                  header: 'Bien',
                  render: (row) => (
                    <span className="text-sm font-medium text-ink">
                      {titleById.get(String(row.propertyId)) || `Bien #${row.propertyId}`}
                    </span>
                  ),
                },
                {
                  key: 'amount',
                  header: 'Montant',
                  align: 'right',
                  render: (row) => (
                    <span className="whitespace-nowrap font-semibold tabular-nums">
                      {formatCurrency(row.totalAmount)}
                    </span>
                  ),
                },
                {
                  key: 'eligible',
                  header: 'Éligibles',
                  align: 'right',
                  render: (row) => (
                    <span className="tabular-nums">
                      {formatNumber(row.totalEligible)}{' '}
                      <span className="text-xs text-ink-subtle">parts</span>
                    </span>
                  ),
                },
                {
                  key: 'claimed',
                  header: 'Réclamé',
                  render: (row) => {
                    const percent = ratioPercent(row.totalClaimed, row.totalAmount);
                    return (
                      <div className="min-w-[130px]">
                        <p className="text-xs font-medium tabular-nums text-ink">
                          {formatCurrency(row.totalClaimed)}
                        </p>
                        <ProgressBar value={percent} size="sm" tone="emerald" className="mt-1.5 w-28" label="Montant réclamé" />
                        <p className="mt-0.5 text-2xs text-ink-subtle">{formatPercent(percent, 0)}</p>
                      </div>
                    );
                  },
                },
                {
                  key: 'id',
                  header: 'Distribution',
                  render: (row) => (
                    <code className="rounded bg-subtle px-1.5 py-0.5 text-xs text-ink-muted">
                      #{row.distributionId}
                    </code>
                  ),
                },
                {
                  key: 'status',
                  header: 'Statut',
                  render: (row) =>
                    toBigIntSafe(row.totalClaimed) >= toBigIntSafe(row.totalAmount) &&
                    toBigIntSafe(row.totalAmount) > 0n ? (
                      <Badge variant="emerald" icon={CheckCircle2}>
                        Soldée
                      </Badge>
                    ) : (
                      <Badge variant="navy" icon={HandCoins}>
                        En cours
                      </Badge>
                    ),
                },
              ]}
            />
          )}
        </div>
      </section>

      <TransactionStatusModal
        open={publishOpen}
        onClose={closePublish}
        busy={publishTx.isBusy}
        status={publishTx.status}
        error={publishTx.error}
        txHash={publishTx.txHash}
        txHashes={publishTx.txHashes}
        onRetry={() => publishTarget && handlePublish(publishTarget)}
        awaitingTitle="Confirmez la publication dans votre wallet"
        awaitingMessage={
          publishTarget
            ? `Le bien « ${publishTarget.title} » sera visible dans la marketplace après confirmation.`
            : undefined
        }
        pendingTitle="Publication en cours"
        successTitle="Bien publié"
        successMessage={
          publishTarget
            ? `« ${publishTarget.title} » est maintenant visible dans la marketplace.`
            : undefined
        }
        failedTitle="La publication a échoué"
      />
    </div>
  );
}

/**
 * Administration de la plateforme : création/publication de biens et dépôt de revenus.
 * Réservée aux wallets connectés possédant le rôle admin (sinon carte d'accès refusé).
 */
export function Admin() {
  const wallet = useWallet();

  if (wallet.isLoading || !wallet.data.address) {
    return (
      <WalletGuard
        title="Connectez votre wallet administrateur"
        description="L'espace d'administration est réservé aux wallets disposant du rôle administrateur."
      />
    );
  }

  if (!wallet.data.isAdmin) return <AccessDenied />;

  return <AdminContent />;
}

export default Admin;


