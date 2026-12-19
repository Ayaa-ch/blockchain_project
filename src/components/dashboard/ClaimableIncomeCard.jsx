import { useState } from 'react';
import { Building2, HandCoins } from 'lucide-react';
import { useWallet } from '@/hooks/useWallet.js';
import { useTransaction } from '@/hooks/useTransaction.js';
import { useToast } from '@/context/ToastContext.jsx';
import {
  ERROR_CODES,
  formatCurrency,
  formatNumber,
  getErrorMessage,
  incomeService,
} from '@/services';
import { Card } from '@/components/ui/Card.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { ProgressBar } from '@/components/ui/ProgressBar.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { SafeImage } from '@/components/ui/SafeImage.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { ErrorState } from '@/components/ui/ErrorState.jsx';
import { ClaimIncomeButton } from '@/components/business/ClaimIncomeButton.jsx';
import { TransactionStatus } from '@/components/transactions/TransactionStatus.jsx';
import { EmptyIncomeIllustration } from '@/components/illustrations/Illustrations.jsx';

/**
 * Carte « Revenus à réclamer » : liste par bien, réclamation unitaire
 * et « Tout réclamer » séquentiel avec progression n/N.
 */
export function ClaimableIncomeCard({
  summaryData,
  isSummaryLoading = false,
  summaryError = null,
  onRefetchAll,
  className,
}) {
  const toast = useToast();
  const wallet = useWallet();
  const claimAllTx = useTransaction();
  const [claimProgress, setClaimProgress] = useState(null);
  const isPaused = Boolean(wallet.data.contractPaused);

  const entries = summaryData?.claimableByProperty || [];
  const totalRaw = summaryData?.totalClaimableRaw || '0';
  const claimTotal =
    entries.reduce((total, entry) => total + Number(entry.pendingCount || 0), 0) || entries.length;

  const handleClaimAll = async () => {
    if (claimAllTx.isBusy || isPaused || entries.length === 0) return;
    claimAllTx.reset();
    setClaimProgress({ done: 0, total: claimTotal });

    let completed = 0;
    const outcome = await claimAllTx.execute(async ({ onSubmitted, onProgress }) => {
      let claimedRaw = 0n;
      const txHashes = [];
      for (const entry of entries) {
        const result = await incomeService.claimIncome(entry.propertyId, {
          onSubmitted,
          onProgress: (progress) => {
            const payload = {
              done: completed + Number(progress?.done || 0),
              total: claimTotal,
              propertyTitle: entry.title,
            };
            setClaimProgress(payload);
            onProgress(payload);
          },
        });
        completed += Number(entry.pendingCount || 1);
        const payload = { done: completed, total: claimTotal };
        setClaimProgress(payload);
        onProgress(payload);
        try {
          claimedRaw += BigInt(result?.claimedRaw || '0');
        } catch {
          /* montant inattendu : ignoré */
        }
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
    await onRefetchAll?.();
  };

  return (
    <Card className={className ? `${className} p-5 sm:p-6` : 'p-5 sm:p-6'} aria-labelledby="claimable-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="claimable-title" className="font-display text-xl font-bold text-ink">
            Revenus à réclamer
          </h2>
          <p className="mt-1 text-sm text-ink-muted">Un loyer en attente par bien distribué.</p>
        </div>
        {entries.length > 0 ? (
          <div className="text-right">
            <p className="amount font-display text-xl font-bold text-brand-emerald-700 dark:text-brand-emerald-300">
              {formatCurrency(totalRaw)}
            </p>
            <p className="text-2xs uppercase tracking-wide text-ink-subtle">disponible</p>
          </div>
        ) : null}
      </div>

      {summaryError ? (
        <ErrorState
          compact
          className="mt-4"
          title="Revenus indisponibles"
          error={summaryError}
          onRetry={() => onRefetchAll?.()}
        />
      ) : isSummaryLoading && entries.length === 0 ? (
        <div className="mt-5 space-y-3" aria-hidden="true">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="h-11 w-14 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="h-8 w-24 rounded-xl" />
            </div>
          ))}
        </div>
      ) : entries.length === 0 ? (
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
          <ul className="mt-4 divide-y divide-line/70">
            {entries.map((entry) => (
              <li
                key={entry.propertyId}
                className="flex flex-col gap-3 py-3.5 first:pt-0 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {entry.property?.imageUrl ? (
                    <SafeImage
                      src={entry.property.imageUrl}
                      alt=""
                      className="h-11 w-14 shrink-0 rounded-xl"
                    />
                  ) : (
                    <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-xl bg-subtle text-ink-subtle">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{entry.title}</p>
                    <p className="text-xs text-ink-muted">
                      {entry.pendingCount} distribution{entry.pendingCount > 1 ? 's' : ''} en attente
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 pl-[68px] sm:justify-end sm:pl-0">
                  <p className="amount text-sm font-semibold text-ink">
                    {formatCurrency(entry.claimableRaw)}
                  </p>
                  <ClaimIncomeButton
                    propertyId={entry.propertyId}
                    onClaimed={onRefetchAll}
                    size="sm"
                    variant="secondary"
                    label="Réclamer"
                  />
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-3 rounded-2xl border border-line/60 bg-subtle/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium text-ink">
                Tout réclamer
                <span className="ml-1 text-ink-muted">
                  ({formatNumber(claimTotal)} transaction{claimTotal > 1 ? 's' : ''})
                </span>
              </p>
              <Button
                variant="primary"
                size="sm"
                leftIcon={HandCoins}
                loading={claimAllTx.isBusy}
                loadingText="Réclamation…"
                disabled={isPaused}
                onClick={handleClaimAll}
              >
                Tout réclamer
              </Button>
            </div>
            {claimProgress ? (
              <ProgressBar
                value={
                  (Number(claimProgress.done) / Math.max(1, Number(claimProgress.total))) * 100
                }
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
            <p className="text-2xs leading-relaxed text-ink-subtle">
              Une signature par distribution en attente. Vous pouvez annuler à tout moment dans
              votre wallet : seules les transactions déjà confirmées sont conservées.
            </p>
          </div>
        </>
      )}
    </Card>
  );
}

export default ClaimableIncomeCard;

