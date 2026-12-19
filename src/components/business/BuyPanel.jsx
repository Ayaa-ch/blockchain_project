import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import env from '@/config/env.js';
import { useWallet } from '@/hooks/useWallet.js';
import { useTransaction } from '@/hooks/useTransaction.js';
import { useToast } from '@/context/ToastContext.jsx';
import {
  ERROR_CODES,
  formatCurrency,
  formatNumber,
  formatPercent,
  getErrorMessage,
  multiplyRaw,
  pluralize,
  propertyService,
} from '@/services';
import { cn } from '@/lib/cn.js';
import { Card } from '@/components/ui/Card.jsx';
import { Badge } from '@/components/ui/Badge.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { QuantityInput } from '@/components/ui/QuantityInput.jsx';
import { ProgressBar } from '@/components/ui/ProgressBar.jsx';
import { ConnectWalletButton } from '@/components/wallet/ConnectWalletButton.jsx';
import { TransactionStatusModal } from '@/components/transactions/TransactionStatus.jsx';

const NOTICE_TONES = {
  warning:
    'border-brand-warning-200 bg-brand-warning-50 text-brand-warning-800 dark:border-brand-warning-500/25 dark:bg-brand-warning-500/10 dark:text-brand-warning-200',
  navy: 'border-navy-200 bg-navy-50 text-navy-800 dark:border-navy-400/25 dark:bg-navy-400/10 dark:text-navy-100',
};

/** Encart d'information coloré (avertissement réseau, bien non publié, stock épuisé…). */
function PanelNotice({ tone = 'navy', icon: Icon = Info, title, text }) {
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
 * Gère : wallet non connecté, mauvais réseau, bien non publié, stock épuisé,
 * solde insuffisant, saisie de quantité, transaction (signature → pending → confirmée / échouée / annulée).
 *
 * @param {{property: object, onPurchased?: () => void|Promise<void>, className?: string}} props
 */
export function BuyPanel({ property, onPurchased, className }) {
  const { data: wallet, refreshBalance, switchNetwork, isSwitching } = useWallet();
  const toast = useToast();
  const tx = useTransaction();

  const available = Math.max(0, Number(property?.availableTokens ?? '0') || 0);
  const totalTokens = Math.max(0, Number(property?.totalTokens ?? '0') || 0);
  const soldTokens = Math.max(0, Number(property?.soldTokens ?? '0') || 0);
  const fundedPercent = totalTokens > 0 ? Math.min(100, (soldTokens / totalTokens) * 100) : 0;
  const yieldPercent = property?.expectedYieldPercent;
  const isPublished = property?.isPublished !== false;
  const soldOut = available <= 0;
  const isConnected = Boolean(wallet.address);
  const isCorrectNetwork = wallet.isCorrectNetwork;

  const [quantity, setQuantity] = useState(() => (available > 0 ? 1 : 0));
  const [modalOpen, setModalOpen] = useState(false);
  const [lastPurchase, setLastPurchase] = useState(null);

  // Borne la quantité quand le stock disponible évolue (achat, rafraîchissement…).
  useEffect(() => {
    setQuantity((current) => {
      if (available <= 0) return 0;
      if (current < 1) return 1;
      if (current > available) return available;
      return current;
    });
  }, [available]);

  // Réinitialise l'état local si l'on change de bien.
  useEffect(() => {
    setLastPurchase(null);
    setModalOpen(false);
  }, [property?.propertyId]);

  const safeQuantity = Math.max(0, Math.min(available, Math.floor(Number(quantity) || 0)));

  const totalRaw = useMemo(() => {
    try {
      return multiplyRaw(property?.pricePerToken ?? '0', safeQuantity);
    } catch {
      return '0';
    }
  }, [property?.pricePerToken, safeQuantity]);

  const totalCost = useMemo(() => toBigInt(totalRaw), [totalRaw]);
  const balanceRaw =
    wallet.tokenBalanceRaw !== null && wallet.tokenBalanceRaw !== undefined
      ? toBigInt(wallet.tokenBalanceRaw)
      : null;
  const insufficient = Boolean(
    isConnected &&
      isCorrectNetwork &&
      balanceRaw !== null &&
      safeQuantity > 0 &&
      balanceRaw < totalCost,
  );
  const missingRaw = insufficient && balanceRaw !== null ? (totalCost - balanceRaw).toString() : '0';
  const ownershipPercent = totalTokens > 0 ? (safeQuantity / totalTokens) * 100 : 0;
  const hasBought = Boolean(lastPurchase);

  const handleBuy = async () => {
    if (tx.isBusy) return;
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
        } à votre portefeuille pour ${formatCurrency(purchase.totalRaw)}.`,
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
    } else {
      toast.error("Échec de l'achat", getErrorMessage(error));
      if (code === ERROR_CODES.INSUFFICIENT_FUNDS || code === ERROR_CODES.TOKENS_UNAVAILABLE) {
        // Le stock ou le solde a pu changer entre-temps : on resynchronise.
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
        className={cn('p-5 sm:p-6 lg:sticky lg:top-24', className)}
      >
        {/* En-tête : prix par part + rendement indicatif */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">
              Prix par part
            </p>
            <p className="mt-1 font-display text-3xl font-semibold leading-none text-ink">
              {formatCurrency(property.pricePerToken)}
            </p>
          </div>
          {yieldPercent !== null && yieldPercent !== undefined ? (
            <Badge variant="emerald" icon={TrendingUp}>
              {formatPercent(yieldPercent)}
            </Badge>
          ) : null}
        </div>

        {/* Mini statistiques */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-line bg-subtle/70 p-3">
            <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Financé
            </p>
            <p className="mt-1 text-sm font-semibold text-ink">{formatPercent(fundedPercent, 0)}</p>
          </div>
          <div className="rounded-xl border border-line bg-subtle/70 p-3">
            <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Parts disponibles
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-ink">
              {formatNumber(available)}
            </p>
          </div>
        </div>
        {totalTokens > 0 ? (
          <ProgressBar
            className="mt-3"
            value={fundedPercent}
            size="sm"
            label={`Financement de ${property.title}`}
          />
        ) : null}

        <div className="mt-5 border-t border-line pt-5">
          {!isPublished ? (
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
              <QuantityInput
                id={`buy-quantity-${property.propertyId}`}
                value={safeQuantity}
                onChange={setQuantity}
                min={1}
                max={available}
                disabled={tx.isBusy}
                label="Nombre de parts"
                helperText={`Maximum ${pluralize(available, 'part disponible', 'parts disponibles')} pour ce bien.`}
              />

              <dl className="mt-5 space-y-2.5 rounded-xl border border-line bg-subtle/60 p-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Total à payer</dt>
                  <dd className="font-display text-xl font-semibold tabular-nums text-ink">
                    {formatCurrency(totalRaw)}
                  </dd>
                </div>
                {isConnected ? (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-muted">Votre solde</dt>
                    <dd
                      className={cn(
                        'font-semibold tabular-nums',
                        insufficient
                          ? 'text-brand-danger-700 dark:text-brand-danger-300'
                          : 'text-ink',
                      )}
                    >
                      {balanceRaw !== null ? (
                        formatCurrency(balanceRaw)
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-subtle">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          Chargement…
                        </span>
                      )}
                    </dd>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Part du bien détenue</dt>
                  <dd className="font-semibold tabular-nums text-ink">
                    {formatPercent(ownershipPercent, 2)}
                  </dd>
                </div>
              </dl>

              {!isConnected ? (
                <div className="mt-5">
                  <ConnectWalletButton size="lg" fullWidth />
                  <p className="mt-3 text-center text-xs leading-relaxed text-ink-subtle">
                    Connectez votre wallet pour connaître votre solde et finaliser votre achat.
                  </p>
                </div>
              ) : !isCorrectNetwork ? (
                <div className="mt-5">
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
                <div className="mt-5">
                  {insufficient ? (
                    <p
                      role="alert"
                      className="mb-3 flex items-start gap-2 rounded-xl border border-brand-danger-200 bg-brand-danger-50 p-3 text-xs leading-relaxed text-brand-danger-700 dark:border-brand-danger-500/25 dark:bg-brand-danger-500/10 dark:text-brand-danger-300"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        Solde insuffisant : il vous manque{' '}
                        <strong>{formatCurrency(missingRaw)}</strong> pour cet achat.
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
                    {insufficient
                      ? 'Solde insuffisant'
                      : `Acheter ${pluralize(safeQuantity, 'part', 'parts')}`}
                  </Button>
                  <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-ink-subtle">
                    <ShieldCheck
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-emerald-600 dark:text-brand-emerald-400"
                      aria-hidden="true"
                    />
                    <span>
                      Transaction sécurisée sur {wallet.network?.name || env.chainName}. Vous
                      confirmerez la demande dans votre wallet avant tout débit.
                    </span>
                  </p>
                </div>
              )}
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
        )} de « ${property.title} » pour ${formatCurrency(totalRaw)}.`}
        pendingTitle="Achat en cours de confirmation"
        pendingMessage="Votre transaction a été envoyée au réseau. Les parts seront créditées dès sa confirmation."
        successTitle="Achat confirmé !"
        successMessage={
          hasBought
            ? `${pluralize(lastPurchase.quantity, 'part', 'parts')} de « ${
                property.title
              } » pour ${formatCurrency(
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
