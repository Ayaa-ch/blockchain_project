import { useState } from 'react';
import { HandCoins } from 'lucide-react';
import { useWallet } from '@/hooks/useWallet.js';
import { useTransaction } from '@/hooks/useTransaction.js';
import { useToast } from '@/context/ToastContext.jsx';
import { ERROR_CODES, formatCurrency, getErrorMessage, incomeService } from '@/services';
import { cn } from '@/lib/cn.js';
import { Button } from '@/components/ui/Button.jsx';
import { TransactionStatusModal } from '@/components/transactions/TransactionStatus.jsx';

/**
 * Bouton « Réclamer » d'un bien : réclame tous les dividendes en attente
 * (une transaction par distribution) avec suivi de progression.
 * `onClaimed` est appelé à la fin (succès comme échec partiel) pour rafraîchir les données.
 */
export function ClaimIncomeButton({
  propertyId,
  onClaimed,
  size = 'sm',
  variant = 'accent',
  className,
  label = 'Réclamer',
  disabled = false,
  fullWidth = false,
  showIcon = true,
}) {
  const toast = useToast();
  const tx = useTransaction();
  const wallet = useWallet();
  const [open, setOpen] = useState(false);

  const runClaim = async () => {
    if (tx.isBusy || wallet.data.contractPaused) return;
    setOpen(true);
    tx.reset();
    const outcome = await tx.execute(({ onSubmitted, onProgress }) =>
      incomeService.claimIncome(propertyId, { onSubmitted, onProgress }),
    );
    onClaimed?.(outcome);

    if (outcome.ok) {
      toast.success(
        'Revenus réclamés',
        `${formatCurrency(outcome.result?.claimedRaw || '0')} transférés dans votre wallet.`,
      );
      return;
    }

    const error = outcome.error;
    if (error?.code === ERROR_CODES.USER_REJECTED) {
      toast.info('Réclamation annulée', getErrorMessage(error));
    } else if (error?.code === ERROR_CODES.NOTHING_TO_CLAIM) {
      toast.info('Rien à réclamer', getErrorMessage(error));
    } else if (outcome.partial?.claimedRaw && outcome.partial.claimedRaw !== '0') {
      toast.warning(
        'Réclamation partielle',
        `${formatCurrency(outcome.partial.claimedRaw)} reçus. ${getErrorMessage(error)}`,
      );
    } else {
      toast.error('Réclamation impossible', getErrorMessage(error));
    }
  };

  const closeModal = () => {
    if (tx.isBusy) return;
    setOpen(false);
    tx.reset();
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={cn(className)}
        leftIcon={showIcon ? HandCoins : undefined}
        disabled={disabled || wallet.data.contractPaused}
        fullWidth={fullWidth}
        onClick={runClaim}
      >
        {label}
      </Button>

      <TransactionStatusModal
        open={open}
        onClose={closeModal}
        busy={tx.isBusy}
        status={tx.status}
        error={tx.error}
        txHash={tx.txHash}
        txHashes={tx.txHashes}
        progress={tx.progress}
        onRetry={runClaim}
        confetti
        awaitingTitle="Confirmez la réclamation dans votre wallet"
        awaitingMessage="Chaque distribution en attente nécessite une signature. Validez-les dans votre wallet pour recevoir vos loyers."
        pendingTitle="Réclamation en cours"
        pendingMessage="Vos loyers seront crédités au fil des confirmations."
        successTitle="Revenus réclamés"
        failedTitle="La réclamation n'a pas abouti"
        rejectedTitle="Réclamation annulée"
        progressLabel="Distributions réclamées"
      />
    </>
  );
}

export default ClaimIncomeButton;
