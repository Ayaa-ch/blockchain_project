import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Coins,
  ExternalLink,
  HandCoins,
  Info,
  Landmark,
} from 'lucide-react';
import env from '@/config/env.js';
import { explorerTxUrl } from '@/config/env.js';
import { useWallet } from '@/hooks/useWallet.js';
import { useTransaction } from '@/hooks/useTransaction.js';
import { useToast } from '@/context/ToastContext.jsx';
import {
  ERROR_CODES,
  formatCurrency,
  getErrorMessage,
  incomeService,
  parseTokenAmount,
  shortenHash,
} from '@/services';
import { cn } from '@/lib/cn.js';
import { Button } from '@/components/ui/Button.jsx';
import { Badge } from '@/components/ui/Badge.jsx';
import { TransactionStatus } from '@/components/transactions/TransactionStatus.jsx';
import { TxStepper } from '@/components/transactions/TxStepper.jsx';

const toRawOrNull = (input) => {
  try {
    if (!String(input || '').trim()) return null;
    return parseTokenAmount(input, env.paymentTokenDecimals);
  } catch {
    return null;
  }
};

/**
 * Dépôt de revenus locatifs (admin) en deux transactions visibles :
 * 1. autorisation du token de paiement, 2. dépôt des revenus.
 */
export function DepositIncomeForm({ properties = [], isLoadingProperties = false, onDeposited, className }) {
  const toast = useToast();
  const wallet = useWallet();
  const isPaused = Boolean(wallet?.data?.contractPaused);
  const step1Tx = useTransaction();
  const step2Tx = useTransaction();

  const eligibleProperties = useMemo(
    () =>
      (Array.isArray(properties) ? properties : []).filter((property) => {
        try {
          return BigInt(property?.soldTokens ?? '0') > 0n;
        } catch {
          return false;
        }
      }),
    [properties],
  );

  const [propertyId, setPropertyId] = useState('');
  const [amount, setAmount] = useState('');
  const [approved, setApproved] = useState(null); // { raw, txHash }
  const [success, setSuccess] = useState(null);

  // Sélectionne le premier bien éligible dès que la liste est chargée.
  useEffect(() => {
    if (eligibleProperties.length === 0) {
      setPropertyId('');
      return;
    }
    setPropertyId((current) => {
      const stillExists = eligibleProperties.some((property) => property.propertyId === current);
      return stillExists ? current : eligibleProperties[0].propertyId;
    });
  }, [eligibleProperties]);

  const parsedRaw = toRawOrNull(amount);
  const amountIsInvalid = amount.trim() !== '' && parsedRaw === null;
  const selectedProperty = eligibleProperties.find((property) => property.propertyId === propertyId) || null;

  const approvedEnough = Boolean(
    approved && parsedRaw && BigInt(approved.raw) >= BigInt(parsedRaw),
  );
  const needsReapproval = Boolean(
    approved && parsedRaw && BigInt(approved.raw) < BigInt(parsedRaw),
  );
  const busy = step1Tx.isBusy || step2Tx.isBusy;

  const handleApprove = async () => {
    if (busy) return;
    if (!parsedRaw) {
      toast.warning('Montant requis', 'Saisissez un montant valide à autoriser.');
      return;
    }
    step1Tx.reset();
    const outcome = await step1Tx.execute(({ onSubmitted }) =>
      incomeService.approvePaymentToken(parsedRaw, { onSubmitted }),
    );
    if (outcome.ok) {
      setApproved({ raw: parsedRaw, txHash: outcome.result?.txHash || null });
      toast.success('Token autorisé', `Le contrat peut transférer ${formatCurrency(parsedRaw)}.`);
    } else if (outcome.error?.code === ERROR_CODES.USER_REJECTED) {
      toast.info('Autorisation annulée', getErrorMessage(outcome.error));
    } else {
      toast.error('Autorisation impossible', getErrorMessage(outcome.error));
    }
  };

  const handleDeposit = async () => {
    if (busy) return;
    if (!selectedProperty || !parsedRaw) {
      toast.warning('Champs requis', 'Sélectionnez un bien et saisissez un montant.');
      return;
    }
    if (!approvedEnough) {
      toast.warning('Autorisation requise', "Autorisez d'abord le montant à déposer (étape 1).");
      return;
    }
    step2Tx.reset();
    const outcome = await step2Tx.execute(({ onSubmitted }) =>
      incomeService.depositRentalIncome(selectedProperty.propertyId, parsedRaw, { onSubmitted }),
    );
    if (outcome.ok) {
      const info = {
        distributionId: outcome.result?.distributionId ?? null,
        txHash: outcome.result?.txHash || null,
        amountRaw: parsedRaw,
        propertyId: selectedProperty.propertyId,
        propertyTitle: selectedProperty.title,
      };
      setSuccess(info);
      setAmount('');
      setApproved(null);
      toast.success(
        'Revenus déposés',
        `Distribution${info.distributionId ? ` #${info.distributionId}` : ''} créée : les investisseurs peuvent réclamer leurs loyers.`,
      );
      onDeposited?.(info);
    } else if (outcome.error?.code === ERROR_CODES.USER_REJECTED) {
      toast.info('Dépôt annulé', getErrorMessage(outcome.error));
    } else {
      toast.error('Dépôt impossible', getErrorMessage(outcome.error));
    }
  };

  const step2Error = step2Tx.isFailed;
  const stepperCurrent = step2Tx.isBusy || step2Tx.isConfirmed || step2Error ? 1 : 0;

  return (
    <section className={cn('space-y-5', className)} aria-label="Déposer des revenus locatifs">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold-50 text-brand-gold-700 dark:bg-brand-gold-500/10 dark:text-brand-gold-300">
          <HandCoins className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-xl font-semibold leading-tight text-ink">
            Déposer des revenus
          </h2>
          <p className="mt-0.5 text-sm text-ink-muted">
            Deux étapes : autoriser le token, puis déposer les loyers du bien.
          </p>
        </div>
      </div>

      <TxStepper
        steps={[{ label: 'Autoriser le token' }, { label: 'Déposer les revenus' }]}
        current={stepperCurrent}
        error={step2Error}
      />

      {isLoadingProperties ? (
        <p className="text-sm text-ink-muted">Chargement des biens…</p>
      ) : eligibleProperties.length === 0 ? (
        <p className="rounded-xl border border-line bg-subtle/60 p-3 text-sm text-ink-muted">
          Aucun bien ne possède encore de parts vendues : le dépôt de revenus est impossible tant
          que des investisseurs n'ont pas acheté de parts.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="deposit-property" className="field-label">
              Bien concerné
            </label>
            <select
              id="deposit-property"
              className="field-input"
              value={propertyId}
              onChange={(event) => {
                setPropertyId(event.target.value);
                setApproved(null);
                setSuccess(null);
              }}
              disabled={busy}
            >
              {eligibleProperties.map((property) => (
                <option key={property.propertyId} value={property.propertyId}>
                  {property.title} ({property.soldTokens} parts vendues)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="deposit-amount" className="field-label">
              Montant à déposer
            </label>
            <div className="relative">
              <input
                id="deposit-amount"
                className="field-input pr-16"
                inputMode="decimal"
                placeholder="Ex. 3 200"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                aria-invalid={amountIsInvalid}
                aria-describedby={amountIsInvalid ? 'deposit-amount-error' : 'deposit-amount-hint'}
                disabled={busy}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-ink-subtle">
                {env.paymentTokenSymbol}
              </span>
            </div>
            {amountIsInvalid ? (
              <p id="deposit-amount-error" role="alert" className="mt-1.5 text-xs font-medium text-brand-danger-700 dark:text-brand-danger-300">
                Montant invalide (exemple : 3 200 ou 3200,50).
              </p>
            ) : (
              <p id="deposit-amount-hint" className="mt-1.5 text-xs text-ink-subtle">
                Réparti entre les détenteurs de parts au prorata.
              </p>
            )}
          </div>
        </div>
      )}

      {eligibleProperties.length > 0 ? (
        <div className="space-y-3">
          {/* Étape 1 : autorisation */}
          <div className="rounded-xl border border-line bg-subtle/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold',
                    approvedEnough
                      ? 'bg-brand-emerald-500 text-white'
                      : 'bg-navy-900 text-white dark:bg-brand-emerald-400 dark:text-navy-950',
                  )}
                  aria-hidden="true"
                >
                  {approvedEnough ? <Check className="h-4 w-4" /> : '1'}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">Autoriser le token</p>
                  <p className="text-xs text-ink-muted">
                    {approvedEnough
                      ? `Autorisation accordée pour ${formatCurrency(approved.raw)}.`
                      : 'Approuve le contrat pour transférer le montant.'}
                  </p>
                </div>
              </div>
              {approvedEnough ? (
                <Badge variant="emerald" icon={Check}>
                  Autorisé
                </Badge>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={Coins}
                  loading={step1Tx.isBusy}
                  loadingText="Autorisation…"
                  disabled={!parsedRaw || busy || isPaused}
                  onClick={handleApprove}
                >
                  {step1Tx.isFailed ? "Réessayer l'autorisation" : 'Autoriser'}
                </Button>
              )}
            </div>
            {needsReapproval ? (
              <p className="mt-2 text-xs font-medium text-brand-warning-700 dark:text-brand-warning-300">
                Le montant a augmenté : une nouvelle autorisation est nécessaire.
              </p>
            ) : null}
            {step1Tx.status !== 'idle' && !approvedEnough ? (
              <TransactionStatus
                compact
                className="mt-3"
                status={step1Tx.status}
                error={step1Tx.error}
                txHash={step1Tx.txHash}
                onRetry={handleApprove}
                awaitingTitle="Confirmez l'autorisation dans votre wallet"
                pendingTitle="Autorisation en cours"
                successTitle="Token autorisé"
              />
            ) : null}
          </div>

          {/* Étape 2 : dépôt */}
          <div className="rounded-xl border border-line bg-subtle/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold',
                    step2Tx.isConfirmed
                      ? 'bg-brand-emerald-500 text-white'
                      : step2Error
                        ? 'bg-brand-danger-600 text-white'
                        : 'bg-subtle text-ink-subtle ring-1 ring-inset ring-line',
                  )}
                  aria-hidden="true"
                >
                  {step2Tx.isConfirmed ? <Check className="h-4 w-4" /> : '2'}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">Déposer les revenus</p>
                  <p className="text-xs text-ink-muted">
                    Crée une distribution répartie entre les porteurs de parts.
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="gold"
                leftIcon={Landmark}
                loading={step2Tx.isBusy}
                loadingText="Dépôt…"
                disabled={!approvedEnough || !parsedRaw || busy || isPaused}
                onClick={handleDeposit}
              >
                Déposer
              </Button>
            </div>
            {!approvedEnough ? (
              <p className="mt-2 flex items-start gap-1.5 text-xs text-ink-subtle">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Disponible après l'autorisation du montant à l'étape 1.
              </p>
            ) : null}
            {step2Tx.status !== 'idle' ? (
              <TransactionStatus
                compact
                className="mt-3"
                status={step2Tx.status}
                error={step2Tx.error}
                txHash={step2Tx.txHash}
                onRetry={handleDeposit}
                awaitingTitle="Confirmez le dépôt dans votre wallet"
                pendingTitle="Dépôt en cours"
                successTitle="Revenus déposés"
              />
            ) : null}
          </div>
        </div>
      ) : null}

      {success ? (
        <div
          role="status"
          className="rounded-xl border border-brand-emerald-200 bg-brand-emerald-50 p-4 text-sm text-brand-emerald-900 dark:border-brand-emerald-500/25 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-100"
        >
          <p className="flex items-center gap-2 font-semibold">
            <Check className="h-4 w-4" aria-hidden="true" />
            Distribution{success.distributionId ? ` #${success.distributionId}` : ''} créée
          </p>
          <p className="mt-1 text-xs leading-relaxed">
            {formatCurrency(success.amountRaw)} déposés pour « {success.propertyTitle} ».
          </p>
          {success.txHash ? (
            <p className="mt-2 flex items-center gap-2 text-xs">
              <code>{shortenHash(success.txHash)}</code>
              <a
                href={explorerTxUrl(success.txHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline"
              >
                Voir sur l'explorateur
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </p>
          ) : null}
          <Button
            variant="link"
            size="xs"
            className="mt-2 text-brand-emerald-800 dark:text-brand-emerald-200"
            rightIcon={ArrowRight}
            onClick={() => setSuccess(null)}
          >
            Déposer un autre montant
          </Button>
        </div>
      ) : null}
    </section>
  );
}

export default DepositIncomeForm;

