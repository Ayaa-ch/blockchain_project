import {
  AlertTriangle,
  Check,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { explorerTxUrl } from '@/config/env.js';
import { ERROR_CODES, formatCurrency, getErrorMessage, shortenHash } from '@/services';
import { cn } from '@/lib/cn.js';
import { Button } from '@/components/ui/Button.jsx';
import { Modal } from '@/components/ui/Modal.jsx';
import { ProgressBar } from '@/components/ui/ProgressBar.jsx';
import { ConfettiBurst } from '@/components/ui/ConfettiBurst.jsx';
import { TxStepper } from '@/components/transactions/TxStepper.jsx';

const TX_STATUS = {
  IDLE: 'idle',
  AWAITING_SIGNATURE: 'awaiting-signature',
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  FAILED: 'failed',
};

const DEFAULT_MESSAGES = {
  awaiting: 'Une demande de signature a été envoyée à votre wallet. Validez-la pour poursuivre.',
  pending: 'Votre transaction a été envoyée. En attente de confirmation sur le réseau…',
  confirmed: 'Tout est bon : la transaction a été enregistrée sur la blockchain.',
  failed: "La transaction n'a pas pu aboutir.",
  rejected: 'Vous avez refusé la demande dans votre wallet. Aucun montant n’a été débité.',
};

/** Lien discret vers l'explorateur pour un hash de transaction. */
function TxHashLink({ hash, className }) {
  if (!hash) return null;
  const url = explorerTxUrl(hash);
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-subtle/60 px-3 py-2',
        className,
      )}
    >
      <code className="text-xs font-medium text-ink-muted" title={hash}>
        {shortenHash(hash)}
      </code>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-emerald-700 underline-offset-2 hover:underline dark:text-brand-emerald-300"
        >
          Voir sur l'explorateur
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );
}

/** Cercle d'icône principal (spinner, coche animée, croix, wallet). */
function StatusIcon({ status, isRejected }) {
  if (status === TX_STATUS.AWAITING_SIGNATURE) {
    return (
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-50 text-navy-700 dark:bg-navy-400/10 dark:text-navy-200">
        <Wallet className="h-7 w-7" aria-hidden="true" />
      </span>
    );
  }
  if (status === TX_STATUS.PENDING) {
    return (
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-emerald-50 text-brand-emerald-700 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-300">
        <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
      </span>
    );
  }
  if (status === TX_STATUS.CONFIRMED) {
    return (
      <span className="flex h-14 w-14 animate-check-pop items-center justify-center rounded-full bg-brand-emerald-500 text-white shadow-glow">
        <Check className="h-7 w-7" strokeWidth={3} aria-hidden="true" />
      </span>
    );
  }
  if (status === TX_STATUS.FAILED) {
    return (
      <span
        className={cn(
          'flex h-14 w-14 items-center justify-center rounded-full text-white',
          isRejected ? 'bg-brand-warning-500' : 'bg-brand-danger-600',
        )}
      >
        <X className="h-7 w-7" strokeWidth={3} aria-hidden="true" />
      </span>
    );
  }
  return null;
}

/**
 * Affichage (non modal) du statut d'une transaction :
 * attente de signature → envoyée (hash + explorateur) → confirmée / échouée / annulée.
 * Ne rend rien au statut `idle`.
 */
export function TransactionStatus({
  status = TX_STATUS.IDLE,
  error = null,
  txHash = null,
  txHashes = [],
  progress = null,
  compact = false,
  confetti = false,
  onRetry,
  onClose,
  retryLabel = 'Réessayer',
  closeLabel = 'Fermer',
  awaitingTitle = 'Confirmez dans votre wallet',
  awaitingMessage,
  pendingTitle = 'Transaction envoyée',
  pendingMessage,
  successTitle = 'Transaction confirmée',
  successMessage,
  failedTitle = "La transaction a échoué",
  rejectedTitle = 'Transaction annulée',
  rejectedMessage,
  progressLabel = 'Progression',
  children,
  className,
}) {
  if (status === TX_STATUS.IDLE) return null;

  const isRejected = error?.code === ERROR_CODES.USER_REJECTED;
  const partialClaimed = error?.partial?.claimedRaw;
  const hasPartial = partialClaimed && (() => {
    try {
      return BigInt(partialClaimed) > 0n;
    } catch {
      return false;
    }
  })();
  const hashList = Array.isArray(txHashes) && txHashes.length > 0 ? txHashes : txHash ? [txHash] : [];
  const lastHash = txHash || hashList[hashList.length - 1] || null;
  const showProgress = progress && Number(progress.total) > 0 && status !== TX_STATUS.AWAITING_SIGNATURE;
  const progressValue =
    status === TX_STATUS.CONFIRMED
      ? 100
      : Math.round(
          (Number(progress?.done || 0) / Math.max(1, Number(progress?.total || 0))) * 100,
        );

  const stepperCurrent =
    status === TX_STATUS.AWAITING_SIGNATURE
      ? 0
      : status === TX_STATUS.PENDING
        ? lastHash
          ? 1
          : 0
        : status === TX_STATUS.CONFIRMED
          ? 3
          : lastHash
            ? 1
            : 0;

  const title =
    status === TX_STATUS.AWAITING_SIGNATURE
      ? awaitingTitle
      : status === TX_STATUS.PENDING
        ? pendingTitle
        : status === TX_STATUS.CONFIRMED
          ? successTitle
          : isRejected
            ? rejectedTitle
            : failedTitle;

  const message =
    status === TX_STATUS.AWAITING_SIGNATURE
      ? awaitingMessage || DEFAULT_MESSAGES.awaiting
      : status === TX_STATUS.PENDING
        ? pendingMessage || DEFAULT_MESSAGES.pending
        : status === TX_STATUS.CONFIRMED
          ? successMessage || DEFAULT_MESSAGES.confirmed
          : isRejected
            ? rejectedMessage || getErrorMessage(error)
            : getErrorMessage(error);

  return (
    <div
      role={status === TX_STATUS.FAILED ? 'alert' : 'status'}
      aria-live="polite"
      className={cn('relative', compact ? 'space-y-3' : 'space-y-5', className)}
    >
      {status === TX_STATUS.CONFIRMED && confetti ? <ConfettiBurst /> : null}

      {!compact ? (
        <TxStepper
          current={stepperCurrent}
          error={status === TX_STATUS.FAILED && !isRejected}
          steps={[
            { label: 'Signature dans votre wallet' },
            { label: 'Confirmation sur le réseau' },
            { label: 'Transaction confirmée' },
          ]}
        />
      ) : null}

      <div className={cn('flex gap-4', compact ? 'items-start' : 'flex-col items-center text-center')}>
        <StatusIcon status={status} isRejected={isRejected} />
        <div className={cn('min-w-0', compact ? 'flex-1' : '')}>
          <h3 className="font-display text-lg font-semibold leading-snug text-ink">{title}</h3>
          {message ? (
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">{message}</p>
          ) : null}
        </div>
      </div>

      {showProgress ? (
        <div>
          <ProgressBar value={progressValue} tone="emerald" label={progressLabel} />
          <div className="mt-1.5 flex justify-between text-xs font-medium text-ink-muted">
            <span>
              {progress?.propertyTitle ? `En cours : ${progress.propertyTitle}` : progressLabel}
            </span>
            <span className="tabular-nums">
              {Math.min(Number(progress.done || 0), Number(progress.total))} / {progress.total}
            </span>
          </div>
        </div>
      ) : null}

      {status === TX_STATUS.AWAITING_SIGNATURE ? (
        <p className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-subtle">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-emerald-600 dark:text-brand-emerald-400" aria-hidden="true" />
          Aucun montant n'est débité tant que vous n'avez pas confirmé.
        </p>
      ) : null}

      {lastHash ? <TxHashLink hash={lastHash} /> : null}

      {status === TX_STATUS.PENDING && hashList.length > 1 ? (
        <p className="text-xs text-ink-subtle">
          {hashList.length} transactions envoyées à votre wallet.
        </p>
      ) : null}

      {status === TX_STATUS.FAILED && hasPartial ? (
        <p className="flex items-start gap-2 rounded-xl border border-brand-warning-200 bg-brand-warning-50 p-3 text-xs leading-relaxed text-brand-warning-800 dark:border-brand-warning-500/25 dark:bg-brand-warning-500/10 dark:text-brand-warning-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {formatCurrency(partialClaimed)} ont déjà été crédités avant l'interruption. Le reste
            pourra être réclamé à nouveau.
          </span>
        </p>
      ) : null}

      {children}

      {onRetry || onClose ? (
        <div className={cn('flex flex-wrap gap-2', compact ? '' : 'justify-center')}>
          {status === TX_STATUS.FAILED && !isRejected && onRetry ? (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              {retryLabel}
            </Button>
          ) : null}
          {onClose ? (
            <Button
              variant={status === TX_STATUS.CONFIRMED ? 'primary' : 'ghost'}
              size="sm"
              onClick={onClose}
            >
              {closeLabel}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Version modale de `TransactionStatus` (achat, réclamation…).
 * La fermeture est bloquée pendant qu'une transaction est active (`busy`).
 */
export function TransactionStatusModal({ open, onClose, busy = false, ...props }) {
  const handleClose = () => {
    if (busy) return;
    onClose?.();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="md"
      hideHeader
      hideClose={busy}
      closeOnBackdrop={!busy}
      bodyClassName="px-6 py-7 sm:px-8 sm:py-8"
    >
      <TransactionStatus {...props} onClose={props.onClose ?? handleClose} />
    </Modal>
  );
}

export default TransactionStatus;
