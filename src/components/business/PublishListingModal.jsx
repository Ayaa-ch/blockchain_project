import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { useToast } from '@/context/ToastContext.jsx';
import {
  formatEthAmount,
  getErrorMessage,
  parseEthAmount,
  propertyService,
} from '@/services';
import { Modal } from '@/components/ui/Modal.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { TxStepper } from '@/components/transactions/TxStepper.jsx';

const STEPS = [{ label: 'Autoriser le marché' }, { label: "Publier l'annonce" }];

/**
 * Fenêtre « Publier une annonce » en deux étapes :
 * 1) setApprovalForAll (autorisation du marché), 2) createListing.
 *
 * @param {{open: boolean, property: object|null, onClose: () => void, onPublished?: (property: object) => void}} props
 */
export function PublishListingModal({ open, property, onClose, onPublished }) {
  const toast = useToast();
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [stepState, setStepState] = useState(null); // {step: 1|2, status}
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setQuantity('');
    setPrice('');
    setStepState(null);
    setError(null);
    setIsBusy(false);
  }, [open, property?.propertyId]);

  const priceWei = (() => {
    try {
      return price.trim() ? parseEthAmount(price) : null;
    } catch {
      return null;
    }
  })();
  const canSubmit =
    !isBusy && /^\d+$/.test(quantity.trim()) && Number(quantity) > 0 && Boolean(priceWei);

  const stepperCurrent = stepState ? stepState.step - (stepState.status === 'done' ? 0 : 1) : 0;
  const hasError = stepState?.status === 'error' || Boolean(error);

  const handleSubmit = async () => {
    if (!property || !canSubmit) return;
    setError(null);
    setIsBusy(true);
    try {
      const published = await propertyService.publishProperty(
        property.propertyId,
        { quantity: quantity.trim(), pricePerShareEth: price.trim() },
        { onStep: setStepState },
      );
      toast.success(
        'Annonce publiée',
        `« ${property.title} » est maintenant visible dans la marketplace.`,
      );
      onPublished?.(published);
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
      title="Publier une annonce"
      description={
        property
          ? `Mettez des parts de « ${property.title} » en vente sur le marché secondaire.`
          : undefined
      }
    >
      <TxStepper steps={STEPS} current={stepperCurrent} error={hasError} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="publish-quantity" className="field-label">
            Nombre de parts
          </label>
          <input
            id="publish-quantity"
            className="field-input"
            inputMode="numeric"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value.replace(/[^\d]/g, ''))}
            placeholder="Ex. 100"
            disabled={isBusy}
          />
        </div>
        <div>
          <label htmlFor="publish-price" className="field-label">
            Prix par part
          </label>
          <div className="relative">
            <input
              id="publish-price"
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
        </div>
      </div>

      {priceWei ? (
        <p className="mt-3 rounded-xl border border-line bg-subtle/60 px-3.5 py-2.5 text-xs text-ink-muted">
          Prix affiché :{' '}
          <strong className="font-semibold text-ink">{formatEthAmount(priceWei)}</strong> par part.
        </p>
      ) : null}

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
          Publier l'annonce
        </Button>
      </div>
    </Modal>
  );
}

export default PublishListingModal;
