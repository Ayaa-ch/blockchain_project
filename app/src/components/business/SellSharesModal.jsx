import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { useToast } from '@/context/ToastContext.jsx';
import {
  formatEthAmount,
  formatNumber,
  getErrorMessage,
  parseEthAmount,
  propertyService,
} from '@/services';
import { Modal } from '@/components/ui/Modal.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { TxStepper } from '@/components/transactions/TxStepper.jsx';

const STEPS = [{ label: 'Autoriser le marché' }, { label: "Publier l'annonce" }];

/**
 * Fenêtre « Revendre » d'une ligne de portefeuille : quantité, prix par part en ETH,
 * et suivi en 2 étapes (autorisation du marché puis publication de l'annonce).
 *
 * @param {{open: boolean, holding: {property: object, balance: string}|null, onClose: () => void, onListed?: () => void}} props
 */
export function SellSharesModal({ open, holding, onClose, onListed }) {
  const toast = useToast();
  const property = holding?.property ?? null;
  const maxShares = Math.max(0, Number(holding?.balance ?? 0) || 0);

  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [stepState, setStepState] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setQuantity(maxShares > 0 ? '1' : '');
    setPrice('');
    setStepState(null);
    setError(null);
    setIsBusy(false);
  }, [open, property?.propertyId, maxShares]);

  const quantityNumber = Number(quantity);
  const quantityValid =
    /^\d+$/.test(String(quantity).trim()) && quantityNumber >= 1 && quantityNumber <= maxShares;
  const priceWei = (() => {
    try {
      return price.trim() ? parseEthAmount(price) : null;
    } catch {
      return null;
    }
  })();
  const canSubmit = !isBusy && quantityValid && Boolean(priceWei);

  const stepperCurrent = stepState ? stepState.step - (stepState.status === 'done' ? 0 : 1) : 0;
  const hasError = stepState?.status === 'error' || Boolean(error);

  const handleSubmit = async () => {
    if (!property || !canSubmit) return;
    setError(null);
    setIsBusy(true);
    try {
      await propertyService.sellShares(
        {
          propertyId: property.propertyId,
          quantity: quantityNumber,
          pricePerShareEth: price.trim(),
        },
        { onStep: setStepState },
      );
      toast.success(
        'Annonce publiée',
        `${formatNumber(quantityNumber)} part(s) de « ${property.title} » en vente à ${formatEthAmount(priceWei)}.`,
      );
      onListed?.();
      onClose?.();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setIsBusy(false);
    }
  };

  const handleClose = () => {
    if (isBusy) return;
    onClose?.();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Revendre des parts"
      description={property ? `Mettez en vente des parts de « ${property.title} ».` : undefined}
    >
      <TxStepper steps={STEPS} current={stepperCurrent} error={hasError} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="sell-quantity" className="field-label">
            Quantité
          </label>
          <input
            id="sell-quantity"
            className="field-input"
            inputMode="numeric"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value.replace(/[^\d]/g, ''))}
            placeholder="Ex. 10"
            aria-invalid={quantity !== '' && !quantityValid}
            disabled={isBusy}
          />
          <p className="mt-1.5 text-xs text-ink-subtle">
            Vous détenez {formatNumber(maxShares)} part(s).
          </p>
        </div>
        <div>
          <label htmlFor="sell-price" className="field-label">
            Prix par part
          </label>
          <div className="relative">
            <input
              id="sell-price"
              className="field-input pr-14"
              inputMode="decimal"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="Ex. 0,25"
              disabled={isBusy}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-ink-subtle">
              ETH
            </span>
          </div>
          {priceWei ? (
            <p className="mt-1.5 text-xs text-ink-subtle">Affiché : {formatEthAmount(priceWei)}</p>
          ) : null}
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-brand-danger-200 bg-brand-danger-50 p-3 text-sm text-brand-danger-700 dark:border-brand-danger-500/25 dark:bg-brand-danger-500/10 dark:text-brand-danger-300"
        >
          {error}
        </p>
      ) : (
        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-ink-subtle">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Deux signatures : autorisation du marché, puis publication de l'annonce.
        </p>
      )}

      <div className="mt-6 flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={handleClose} disabled={isBusy}>
          Annuler
        </Button>
        <Button onClick={handleSubmit} loading={isBusy} loadingText="Publication…" disabled={!canSubmit}>
          Mettre en vente
        </Button>
      </div>
    </Modal>
  );
}

export default SellSharesModal;
