import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import { useWallet } from '@/hooks/useWallet.js';
import { useTransaction } from '@/hooks/useTransaction.js';
import { useToast } from '@/context/ToastContext.jsx';
import {
  ERROR_CODES,
  formatEthAmount,
  formatNumber,
  getErrorMessage,
  multiplyRaw,
  pluralize,
  propertyService,
} from '@/services';
import { cn } from '@/lib/cn.js';
import { Card } from '@/components/ui/Card.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { ConnectWalletButton } from '@/components/wallet/ConnectWalletButton.jsx';
import { TransactionStatusModal } from '@/components/transactions/TransactionStatus.jsx';

const NOTICE_TONES = {
  warning:
    'border-brand-warning-200 bg-brand-warning-50 text-brand-warning-800 dark:border-brand-warning-500/25 dark:bg-brand-warning-500/10 dark:text-brand-warning-200',
  navy: 'border-navy-200 bg-navy-50 text-navy-800 dark:border-navy-400/25 dark:bg-navy-400/10 dark:text-navy-100',
};

/** Encart d'information coloré (avertissement réseau, bien non publié, stock épuisé…). */
function PanelNotice({ tone = 'navy', icon: Icon = Clock, title, text }) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-xl border p-3.5',
        NOTICE_TONES[tone] || NOTICE_TONES.navy,
      )}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        {text ? <p className="mt-0.5 text-xs leading-relaxed opacity-90">{text}</p> : null}
      </div>
    </div>
  );
}

function toBigInt(value, fallback = 0n) {
  try {
    return BigInt(value ?? fallback);
  } catch {
    return fallback;
  }
}

/**
 * Panneau d'achat sticky de la page détail d'un bien.
 * Achat sur l'annonce la moins chère, paiement en ETH, états complets
 * (wallet non connecté, mauvais réseau, bien non publié, stock épuisé,
 * solde insuffisant, contrat en pause, transaction en cours).
 *
 * @param {{property: object, onPurchased?: () => void|Promise<void>, className?: string}} props
 */
export function BuyPanel({ property, onPurchased, className }) {
  const { data: wallet, refreshBalance, switchNetwork, isSwitching } = useWallet();
  const toast = useToast();
  const tx = useTransaction();

  const listings = Array.isArray(property?.listings) ? property.listings : [];
  const cheapestListing = listings[0] ?? null;
  const maxQuantity = cheapestListing
    ? Math.max(0, Number(cheapestListing.quantity) || 0)
    : Math.max(0, Number(property?.availableTokens ?? '0') || 0);
  const priceWei = cheapestListing?.pricePerShareWei ?? property?.pricePerToken ?? '0';
  const isPublished = property?.isPublished !== false;
  const soldOut = maxQuantity <= 0;
  const isConnected = Boolean(wallet.address);
  const isCorrectNetwork = wallet.isCorrectNetwork;
  const isPaused = Boolean(wallet.contractPaused);

  const [quantity, setQuantity] = useState(() => (maxQuantity > 0 ? 1 : 0));
  const [modalOpen, setModalOpen] = useState(false);
  const [lastPurchase, setLastPurchase] = useState(null);

  // Borne la quantité quand le stock disponible évolue (achat, rafraîchissement…).
  useEffect(() => {
    setQuantity((current) => {
      if (maxQuantity <= 0) return 0;
      if (current < 1) return 1;
      if (current > maxQuantity) return maxQuantity;
      return current;
    });
  }, [maxQuantity]);

  // Réinitialise l'état local si l'on change de bien.
  useEffect(() => {
    setLastPurchase(null);
    setModalOpen(false);
  }, [property?.propertyId]);

  const safeQuantity = Math.max(0, Math.min(maxQuantity, Math.floor(Number(quantity) || 0)));

  const totalRaw = useMemo(() => {
    try {
      return multiplyRaw(priceWei, safeQuantity);
    } catch {
      return '0';
    }
  }, [priceWei, safeQuantity]);

  const totalCost = useMemo(() => toBigInt(totalRaw), [totalRaw]);
  const nativeBalanceRaw =
    wallet.nativeBalanceRaw !== null && wallet.nativeBalanceRaw !== undefined
      ? toBigInt(wallet.nativeBalanceRaw)
      : null;
  const insufficient = Boolean(
    isConnected &&
      isCorrectNetwork &&
      nativeBalanceRaw !== null &&
      safeQuantity > 0 &&
      nativeBalanceRaw < totalCost,
  );
  const missingRaw =
    insufficient && nativeBalanceRaw !== null ? (totalCost - nativeBalanceRaw).toString() : '0';
  const hasBought = Boolean(lastPurchase);

  const decrease = () => setQuantity((current) => Math.max(1, Math.floor(Number(current) || 1) - 1));
  const increase = () =>
    setQuantity((current) => Math.min(maxQuantity, Math.floor(Number(current) || 0) + 1));

  const handleBuy = async () => {
    if (tx.isBusy || isPaused) return;
    if (safeQuantity <= 0 || soldOut || !isPublished) return;

    setModalOpen(true);
    tx.reset();
    const purchase = { quantity: safeQuantity, totalRaw };

    const outcome = await tx.execute(({ onSubmitted }) =>
      propertyService.buyTokens(property.propertyId, purchase.quantity, { onSubmitted }),
    );

    if (outcome.ok) {
      setLastPurchase(purchase);
      toast.success(
        'Achat confirmé',
        `${pluralize(purchase.quantity, 'part', 'parts')} de « ${property.title} » ajoutée${
          purchase.quantity > 1 ? 's' : ''
        } à votre portefeuille pour ${formatEthAmount(purchase.totalRaw)}.`,
      );
      await Promise.all([Promise.resolve(onPurchased?.()), refreshBalance()]);
      setQuantity(1);
      return;
    }

    const error = outcome.error;
    const code = error?.code;
    if (code === ERROR_CODES.USER_REJECTED) {
      toast.info('Achat annulé', getErrorMessage(error));
    } else if (code === ERROR_CODES.WRONG_NETWORK) {
      toast.warning('Mauvais réseau', getErrorMessage(error));
    } else if (code === ERROR_CODES.CONTRACT_PAUSED) {
      toast.warning('Contrat en pause', getErrorMessage(error));
    } else {
      toast.error("Échec de l'achat", getErrorMessage(error));
      if (code === ERROR_CODES.INSUFFICIENT_FUNDS || code === ERROR_CODES.TOKENS_UNAVAILABLE) {
        refreshBalance();
        onPurchased?.();
      }
    }
  };

  const closeModal = () => {
    if (tx.isBusy) return;
    setModalOpen(false);
    tx.reset();
  };

  return (
    <>
      <Card
        as="aside"
        aria-label="Acheter des parts"
        elevation="card"
        style={{ backgroundColor: 'rgb(var(--surface-raised) / 0.88)' }}
        className={cn('p-5 backdrop-blur-xl sm:p-6 lg:sticky lg:top-24', className)}
      >
        <div>
          <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">
            Prix par part
          </p>
          <p className="mt-1 font-display text-3xl font-semibold leading-none text-ink">
            {formatEthAmount(priceWei)}
          </p>
          {listings.length > 1 && cheapestListing ? (
            <p className="mt-1.5 text-xs text-ink-subtle">
              Annonce #{cheapestListing.listingId} · {formatEthAmount(cheapestListing.pricePerShareWei)}
            </p>
          ) : null}
        </div>

        <div className="mt-5 border-t border-line pt-5">
          {isPaused ? (
            <PanelNotice
              tone="warning"
              icon={AlertCircle}
              title="Contrat en pause"
              text="Les opérations sont temporairement suspendues par l'administrateur. Réessayez plus tard."
            />
          ) : !isPublished ? (
            <PanelNotice
              tone="warning"
              icon={Clock}
              title="Bientôt disponible"
              text="Ce bien n'est pas encore publié : il ne peut pas encore être acheté."
            />
          ) : soldOut ? (
            <>
              <PanelNotice
                tone="navy"
                icon={CheckCircle2}
                title="Plus de parts disponibles"
                text="Toutes les parts de ce bien ont déjà été achetées. Explorez d'autres biens dans la marketplace."
              />
              <Button
                to="/marketplace"
                variant="secondary"
                size="lg"
                fullWidth
                className="mt-4"
                rightIcon={ArrowRight}
              >
                Voir d'autres biens
              </Button>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor={`buy-quantity-${property.propertyId}`}
                    className="field-label mb-0"
                  >
                    Nombre de parts
                  </label>
                  <span className="text-xs font-medium text-ink-subtle">
                    {formatNumber(maxQuantity)} disponibles
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={decrease}
                    disabled={tx.isBusy || safeQuantity <= 1}
                    aria-label="Diminuer la quantité"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-raised text-ink transition-colors duration-150 hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <input
                    id={`buy-quantity-${property.propertyId}`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={maxQuantity}
                    value={safeQuantity}
                    onChange={(event) =>
                      setQuantity(
                        Math.max(1, Math.min(maxQuantity, Number(event.target.value) || 1)),
                      )
                    }
                    disabled={tx.isBusy}
                    className="field-input text-center tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={increase}
                    disabled={tx.isBusy || safeQuantity >= maxQuantity}
                    aria-label="Augmenter la quantité"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-raised text-ink transition-colors duration-150 hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-line bg-subtle/60 p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-ink-muted">Total à payer</span>
                  <span className="font-display text-2xl font-semibold tabular-nums text-ink">
                    {formatEthAmount(totalRaw)}
                  </span>
                </div>
                {isConnected ? (
                  <p
                    className={cn(
                      'mt-1 text-xs tabular-nums',
                      insufficient
                        ? 'text-brand-danger-700 dark:text-brand-danger-300'
                        : 'text-ink-subtle',
                    )}
                  >
                    Votre solde :{' '}
                    {nativeBalanceRaw !== null ? (
                      formatEthAmount(nativeBalanceRaw.toString())
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        chargement…
                      </span>
                    )}
                  </p>
                ) : null}
              </div>

              {!isConnected ? (
                <div className="mt-4">
                  <ConnectWalletButton size="lg" fullWidth />
                </div>
              ) : !isCorrectNetwork ? (
                <div className="mt-4">
                  <PanelNotice
                    tone="warning"
                    icon={AlertCircle}
                    title="Mauvais réseau"
                    text={`Votre wallet est connecté sur ${
                      wallet.network?.name || 'un autre réseau'
                    }. Basculez sur ${wallet.expectedNetwork.name} pour investir.`}
                  />
                  <Button
                    variant="gold"
                    size="lg"
                    fullWidth
                    className="mt-3"
                    loading={isSwitching}
                    loadingText="Changement de réseau…"
                    leftIcon={ArrowLeftRight}
                    onClick={() => switchNetwork()}
                  >
                    Changer de réseau
                  </Button>
                </div>
              ) : (
                <div className="mt-4">
                  {insufficient ? (
                    <p
                      role="alert"
                      className="mb-3 flex items-start gap-2 rounded-xl border border-brand-danger-200 bg-brand-danger-50 p-3 text-xs leading-relaxed text-brand-danger-700 dark:border-brand-danger-500/25 dark:bg-brand-danger-500/10 dark:text-brand-danger-300"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        Solde ETH insuffisant : il vous manque{' '}
                        <strong>{formatEthAmount(missingRaw)}</strong> pour cet achat.
                      </span>
                    </p>
                  ) : null}
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    leftIcon={ShoppingCart}
                    disabled={insufficient || safeQuantity <= 0 || tx.isBusy}
                    onClick={handleBuy}
                  >
                    Acheter des parts
                  </Button>
                </div>
              )}

              <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-ink-subtle">
                <ShieldCheck
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-emerald-600 dark:text-brand-emerald-400"
                  aria-hidden="true"
                />
                <span>Vous confirmez dans votre wallet avant tout débit.</span>
              </p>
            </>
          )}
        </div>
      </Card>

      <TransactionStatusModal
        open={modalOpen}
        onClose={closeModal}
        busy={tx.isBusy}
        status={tx.status}
        error={tx.error}
        txHash={tx.txHash}
        txHashes={tx.txHashes}
        onRetry={handleBuy}
        confetti
        awaitingTitle="Confirmez votre achat dans votre wallet"
        awaitingMessage={`Vous allez acquérir ${pluralize(
          safeQuantity,
          'part',
          'parts',
        )} de « ${property.title} » pour ${formatEthAmount(totalRaw)}.`}
        pendingTitle="Achat en cours de confirmation"
        pendingMessage="Votre transaction a été envoyée au réseau. Les parts seront créditées dès sa confirmation."
        successTitle="Achat confirmé !"
        successMessage={
          hasBought
            ? `${pluralize(lastPurchase.quantity, 'part', 'parts')} de « ${
                property.title
              } » pour ${formatEthAmount(
                lastPurchase.totalRaw,
              )} ${lastPurchase.quantity > 1 ? 'ont été ajoutées' : 'a été ajoutée'} à votre portefeuille.`
            : undefined
        }
        failedTitle="L'achat n'a pas abouti"
      />
    </>
  );
}

export default BuyPanel;
