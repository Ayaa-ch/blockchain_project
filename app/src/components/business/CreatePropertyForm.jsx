import { useEffect, useState } from 'react';
import { Building2, ImagePlus, Info, RotateCcw, Send, X } from 'lucide-react';
import { useWallet } from '@/hooks/useWallet.js';
import { useToast } from '@/context/ToastContext.jsx';
import { ERROR_CODES, getErrorMessage, propertyService } from '@/services';
import { cn } from '@/lib/cn.js';
import { Button } from '@/components/ui/Button.jsx';
import { PublishListingModal } from '@/components/business/PublishListingModal.jsx';

const ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

// L'image choisie sur l'ordinateur est intégrée aux métadonnées du bien :
// elle est donc redimensionnée/compressée avant envoi (limite sur la data URL).
const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024;
const MAX_EMBEDDED_IMAGE_CHARS = 24_000;
const IMAGE_URL_PATTERN = /^(https?:\/\/|ipfs:\/\/|data:image\/|\/)/;

const INITIAL_VALUES = {
  title: '',
  location: '',
  metadataURI: '',
  imageUrl: '',
  totalTokens: '',
  initialHolder: '',
};

/** Lit un fichier image, le redimensionne (640 px max) et le compresse en JPEG data URL. */
async function compressImageFile(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas indisponible');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    let quality = 0.72;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > MAX_EMBEDDED_IMAGE_CHARS && quality > 0.3) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }
    return dataUrl;
  } catch {
    // Repli : lecture directe du fichier en data URL (formats non décodables en canvas inclus).
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error ?? new Error('Lecture du fichier impossible'));
      reader.readAsDataURL(file);
    });
  }
}

/** Champ de formulaire standardisé (label, erreur accessible, hint). */
function Field({ id, label, error, hint, required = false, children, className }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
        {required ? (
          <span className="ml-0.5 text-brand-danger-600 dark:text-brand-danger-400" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-medium text-brand-danger-700 dark:text-brand-danger-300">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Formulaire admin de création d'un bien, puis proposition de publication
 * d'une annonce (fenêtre en 2 étapes).
 * `onCreated` reçoit le bien créé pour rafraîchir la liste.
 */
export function CreatePropertyForm({ onCreated, className }) {
  const toast = useToast();
  const wallet = useWallet();
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [created, setCreated] = useState(null);
  const [publishOpen, setPublishOpen] = useState(false);

  const connectedAddress = wallet.data.address || '';

  // Détenteur initial par défaut : l'administrateur connecté.
  useEffect(() => {
    if (!connectedAddress) return;
    setValues((current) =>
      current.initialHolder ? current : { ...current, initialHolder: connectedAddress },
    );
  }, [connectedAddress]);

  const setField = (name, value) => {
    if (name === 'imageUrl') setImagePreviewError(false);
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  };

  /** Image choisie sur l'ordinateur : compression puis remplissage du champ URL. */
  const handleImageFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // permet de re-choisir le même fichier ensuite
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors((current) => ({ ...current, imageUrl: 'Le fichier doit être une image.' }));
      return;
    }
    if (file.size > MAX_IMAGE_FILE_BYTES) {
      setErrors((current) => ({ ...current, imageUrl: 'Image trop lourde : 10 Mo maximum avant compression.' }));
      return;
    }
    setIsProcessingImage(true);
    try {
      const dataUrl = await compressImageFile(file);
      if (dataUrl.length > MAX_EMBEDDED_IMAGE_CHARS) {
        setErrors((current) => ({
          ...current,
          imageUrl:
            'Image trop lourde à stocker dans les métadonnées du bien. Utilisez plutôt une URL d’image (http… ou ipfs://…).',
        }));
        return;
      }
      setField('imageUrl', dataUrl);
    } catch {
      setErrors((current) => ({ ...current, imageUrl: 'Impossible de lire ce fichier image.' }));
    } finally {
      setIsProcessingImage(false);
    }
  };

  const validate = () => {
    const next = {};
    if (values.title.trim().length < 3) next.title = 'Le nom doit contenir au moins 3 caractères.';
    if (values.location.trim().length < 3) {
      next.location = 'La localisation doit contenir au moins 3 caractères.';
    }
    const total = Number(values.totalTokens);
    if (
      !/^\d+$/.test(values.totalTokens.trim()) ||
      !Number.isInteger(total) ||
      total < 1 ||
      total > 10_000_000
    ) {
      next.totalTokens = 'Entier compris entre 1 et 10 000 000.';
    }
    if (values.initialHolder.trim() && !ADDRESS_PATTERN.test(values.initialHolder.trim())) {
      next.initialHolder = 'Adresse Ethereum invalide (0x… 40 caractères hexadécimaux).';
    }
    if (values.imageUrl.trim() && !IMAGE_URL_PATTERN.test(values.imageUrl.trim())) {
      next.imageUrl = 'URL invalide : commencez par http(s)://, ipfs:// ou choisissez un fichier image.';
    }
    // Les métadonnées manuelles remplacent tout le reste : image et metadataURI sont incompatibles.
    if (values.metadataURI.trim() && values.imageUrl.trim()) {
      next.metadataURI =
        'Videz ce champ pour utiliser l’image choisie, ou retirez l’image pour garder vos métadonnées manuelles.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const property = await propertyService.createProperty({
        title: values.title.trim(),
        location: values.location.trim(),
        metadataURI: values.metadataURI.trim(),
        imageUrl: values.imageUrl.trim() || undefined,
        totalTokens: values.totalTokens.trim(),
        initialHolder: values.initialHolder.trim() || connectedAddress,
      });
      toast.success(
        'Bien créé',
        `« ${property.title} » a été enregistré. Publiez une annonce pour le rendre visible.`,
      );
      setCreated(property);
      setValues({ ...INITIAL_VALUES, initialHolder: connectedAddress });
      setErrors({});
      setImagePreviewError(false);
      onCreated?.(property);
    } catch (caught) {
      const message = getErrorMessage(caught);
      setSubmitError(message);
      if (caught?.code === ERROR_CODES.USER_REJECTED) {
        toast.info('Création annulée', message);
      } else {
        toast.error('Création impossible', message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const imageValue = values.imageUrl.trim();
  const imagePreviewSrc =
    imageValue && !imageValue.startsWith('ipfs://') && !imagePreviewError ? imageValue : null;

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className={cn('space-y-5', className)} aria-label="Créer un bien">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700 dark:bg-navy-400/10 dark:text-navy-200">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-xl font-semibold leading-tight text-ink">Créer un bien</h2>
            <p className="mt-0.5 text-sm text-ink-muted">
              Le bien est enregistré sans annonce, puis publié sur le marché secondaire.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="property-title" label="Nom du bien" required error={errors.title}>
            <input
              id="property-title"
              className="field-input"
              value={values.title}
              onChange={(event) => setField('title', event.target.value)}
              placeholder="Ex. Villa des Oliviers"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'property-title-error' : undefined}
              disabled={isSubmitting}
              maxLength={120}
            />
          </Field>
          <Field id="property-location" label="Localisation" required error={errors.location}>
            <input
              id="property-location"
              className="field-input"
              value={values.location}
              onChange={(event) => setField('location', event.target.value)}
              placeholder="Ex. Nice, France"
              aria-invalid={Boolean(errors.location)}
              aria-describedby={errors.location ? 'property-location-error' : undefined}
              disabled={isSubmitting}
              maxLength={120}
            />
          </Field>
        </div>

        <Field
          id="property-metadata"
          label="metadataURI"
          hint="Adresse des métadonnées du bien (IPFS ou URL). Générée automatiquement si vide."
        >
          <input
            id="property-metadata"
            className="field-input"
            value={values.metadataURI}
            onChange={(event) => setField('metadataURI', event.target.value)}
            placeholder="ipfs://…"
            disabled={isSubmitting}
            maxLength={300}
          />
        </Field>

        <Field
          id="property-image"
          label="Image du bien (optionnel)"
          error={errors.imageUrl}
          hint={
            values.metadataURI.trim()
              ? 'L’image ne sera utilisée que si metadataURI (ci-dessus) est vide.'
              : 'URL http(s):// ou ipfs://, ou choisissez un fichier sur l’ordinateur (compressé automatiquement).'
          }
        >
          <div className="space-y-3">
            <input
              id="property-image"
              className="field-input"
              value={values.imageUrl}
              onChange={(event) => setField('imageUrl', event.target.value)}
              placeholder="https://…/photo.jpg ou ipfs://…"
              aria-invalid={Boolean(errors.imageUrl)}
              aria-describedby={errors.imageUrl ? 'property-image-error' : 'property-image-hint'}
              disabled={isSubmitting || isProcessingImage}
            />
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="property-image-file"
                className={cn(
                  'inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-raised px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-subtle',
                  (isSubmitting || isProcessingImage) && 'pointer-events-none opacity-50',
                )}
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                {isProcessingImage ? 'Lecture de l’image…' : 'Choisir une image sur l’ordinateur'}
              </label>
              <input
                id="property-image-file"
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={isSubmitting || isProcessingImage}
                onChange={handleImageFile}
              />
              {imageValue ? (
                <button
                  type="button"
                  onClick={() => setField('imageUrl', '')}
                  disabled={isSubmitting || isProcessingImage}
                  className="inline-flex items-center gap-1 text-sm font-medium text-brand-danger-600 hover:text-brand-danger-700 dark:text-brand-danger-400 dark:hover:text-brand-danger-300"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Retirer l’image
                </button>
              ) : null}
            </div>
            {imagePreviewSrc ? (
              <img
                src={imagePreviewSrc}
                alt="Aperçu de l’image du bien"
                className="h-40 w-full max-w-md rounded-xl border border-line object-cover"
                onError={() => setImagePreviewError(true)}
              />
            ) : null}
          </div>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="property-total-tokens"
            label="Quantité initiale de parts"
            required
            error={errors.totalTokens}
            hint="Parts créées et remises au détenteur initial."
          >
            <input
              id="property-total-tokens"
              className="field-input"
              inputMode="numeric"
              value={values.totalTokens}
              onChange={(event) => setField('totalTokens', event.target.value.replace(/[^\d]/g, ''))}
              placeholder="Ex. 1000"
              aria-invalid={Boolean(errors.totalTokens)}
              aria-describedby={errors.totalTokens ? 'property-total-tokens-error' : 'property-total-tokens-hint'}
              disabled={isSubmitting}
            />
          </Field>
          <Field
            id="property-initial-holder"
            label="Adresse du détenteur initial"
            error={errors.initialHolder}
            hint="Par défaut : votre adresse administrateur connectée."
          >
            <input
              id="property-initial-holder"
              className="field-input font-mono text-xs"
              value={values.initialHolder}
              onChange={(event) => setField('initialHolder', event.target.value)}
              placeholder={connectedAddress || '0x…'}
              aria-invalid={Boolean(errors.initialHolder)}
              aria-describedby={errors.initialHolder ? 'property-initial-holder-error' : 'property-initial-holder-hint'}
              disabled={isSubmitting}
            />
          </Field>
        </div>

        {created ? (
          <div
            role="status"
            className="rounded-xl border border-brand-emerald-200 bg-brand-emerald-50 p-4 text-sm text-brand-emerald-900 dark:border-brand-emerald-500/25 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-100"
          >
            <p className="font-semibold">
              « {created.title} » créé (bien #{created.propertyId})
            </p>
            <p className="mt-1 text-xs leading-relaxed">
              Aucune annonce n'est encore publiée : le bien n'apparaît pas dans la marketplace.
            </p>
            <Button
              size="sm"
              variant="secondary"
              leftIcon={Send}
              className="mt-3"
              onClick={() => setPublishOpen(true)}
            >
              Publier une annonce
            </Button>
          </div>
        ) : null}

        <p className="flex items-start gap-2 rounded-xl border border-navy-200 bg-navy-50 p-3 text-xs leading-relaxed text-navy-800 dark:border-navy-400/25 dark:bg-navy-400/10 dark:text-navy-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          La création enregistre le bien et remet les parts au détenteur initial. La publication
          d'une annonce se fait ensuite en deux étapes.
        </p>

        {submitError ? (
          <p role="alert" className="rounded-xl border border-brand-danger-200 bg-brand-danger-50 p-3 text-sm text-brand-danger-700 dark:border-brand-danger-500/25 dark:bg-brand-danger-500/10 dark:text-brand-danger-300">
            {submitError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
          <Button
            type="button"
            variant="ghost"
            leftIcon={RotateCcw}
            onClick={() => {
              setValues({ ...INITIAL_VALUES, initialHolder: connectedAddress });
              setErrors({});
              setSubmitError(null);
              setCreated(null);
              setImagePreviewError(false);
            }}
            disabled={isSubmitting}
          >
            Réinitialiser
          </Button>
          <Button type="submit" loading={isSubmitting} loadingText="Création en cours…" disabled={isProcessingImage}>
            Créer le bien
          </Button>
        </div>
      </form>

      <PublishListingModal
        open={publishOpen}
        property={created}
        onClose={() => setPublishOpen(false)}
        onPublished={() => onCreated?.(created)}
      />
    </>
  );
}

export default CreatePropertyForm;
