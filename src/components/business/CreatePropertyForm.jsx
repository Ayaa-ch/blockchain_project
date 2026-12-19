import { useEffect, useRef, useState } from 'react';
import { Building2, ImagePlus, Info, RotateCcw, Trash2, UploadCloud } from 'lucide-react';
import env from '@/config/env.js';
import { useToast } from '@/context/ToastContext.jsx';
import {
  ERROR_CODES,
  formatCurrency,
  getErrorMessage,
  parseTokenAmount,
  propertyService,
} from '@/services';
import { cn } from '@/lib/cn.js';
import { Button } from '@/components/ui/Button.jsx';
import { ProgressBar } from '@/components/ui/ProgressBar.jsx';
import { SafeImage } from '@/components/ui/SafeImage.jsx';

const PROPERTY_TYPES = [
  'Appartement',
  'Villa',
  'Bureaux',
  'Local commercial',
  'Résidence étudiante',
  'Riad',
  'Autre',
];

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const INITIAL_VALUES = {
  title: '',
  location: '',
  propertyType: 'Appartement',
  description: '',
  totalTokens: '',
  price: '',
  yieldPercent: '',
};

const slugify = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'bien';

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
 * Formulaire admin de création d'un bien (brouillon) avec upload d'image simulé.
 * `onCreated` reçoit le bien créé pour rafraîchir la liste.
 */
export function CreatePropertyForm({ onCreated, className }) {
  const toast = useToast();
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [image, setImage] = useState(null); // { dataUrl, name, size }
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const fileInputRef = useRef(null);
  const uploadTimerRef = useRef(null);

  useEffect(
    () => () => {
      if (uploadTimerRef.current) clearInterval(uploadTimerRef.current);
    },
    [],
  );

  const setField = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  };

  const clearUpload = () => {
    if (uploadTimerRef.current) clearInterval(uploadTimerRef.current);
    setImage(null);
    setUploadProgress(0);
    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Fichier refusé', 'Choisissez une image (JPG, PNG, WebP…).');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('Image trop volumineuse', 'La taille maximale est de 5 Mo.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setImage({ dataUrl: String(reader.result), name: file.name, size: file.size });
      setUploadProgress(0);
      setIsUploading(true);
      if (uploadTimerRef.current) clearInterval(uploadTimerRef.current);
      // Upload simulé (aucun serveur) : progression de 0 à 100 % en ~1,2 s.
      uploadTimerRef.current = setInterval(() => {
        setUploadProgress((current) => {
          const next = Math.min(100, current + 8 + Math.round(Math.random() * 10));
          if (next >= 100) {
            clearInterval(uploadTimerRef.current);
            uploadTimerRef.current = null;
            setIsUploading(false);
          }
          return next;
        });
      }, 90);
    };
    reader.onerror = () => toast.error('Lecture impossible', "Le fichier n'a pas pu être lu.");
    reader.readAsDataURL(file);
  };

  const validate = () => {
    const next = {};
    if (values.title.trim().length < 3) next.title = 'Le titre doit contenir au moins 3 caractères.';
    if (values.location.trim().length < 3) {
      next.location = 'La localisation doit contenir au moins 3 caractères.';
    }
    const total = Number(values.totalTokens);
    if (!/^\d+$/.test(values.totalTokens.trim()) || !Number.isInteger(total) || total < 1 || total > 10_000_000) {
      next.totalTokens = 'Entier compris entre 1 et 10 000 000.';
    }
    let priceRaw = null;
    try {
      if (!values.price.trim()) throw new Error('missing');
      priceRaw = parseTokenAmount(values.price, env.paymentTokenDecimals);
    } catch {
      next.price = 'Prix par part invalide (exemple : 250 ou 250,50).';
    }
    if (values.yieldPercent.trim() !== '') {
      const parsed = Number(values.yieldPercent.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
        next.yieldPercent = 'Rendement attendu entre 0 et 100.';
      }
    }
    setErrors(next);
    return { valid: Object.keys(next).length === 0, priceRaw };
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError(null);
    if (isUploading) {
      toast.warning('Upload en cours', "Attendez la fin de l'envoi de l'image.");
      return;
    }
    const { valid, priceRaw } = validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      const created = await propertyService.createProperty({
        title: values.title.trim(),
        location: values.location.trim(),
        propertyType: values.propertyType,
        description: values.description.trim(),
        totalTokens: values.totalTokens.trim(),
        pricePerToken: priceRaw,
        expectedYieldPercent:
          values.yieldPercent.trim() === '' ? null : Number(values.yieldPercent.replace(',', '.')),
        imageUrl: image?.dataUrl,
        metadataURI: `ipfs://valorim-demo/properties/${slugify(values.title)}-${Date.now()}.json`,
      });
      toast.success(
        'Bien créé',
        `« ${created.title} » a été ajouté en brouillon. Publiez-le pour le rendre visible.`,
      );
      setValues(INITIAL_VALUES);
      setErrors({});
      clearUpload();
      onCreated?.(created);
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

  const totalTokensNumber = Number(values.totalTokens) || 0;
  const estimatedTotal = (() => {
    try {
      if (!values.price.trim() || totalTokensNumber <= 0) return null;
      return (
        BigInt(parseTokenAmount(values.price, env.paymentTokenDecimals)) *
        BigInt(totalTokensNumber)
      ).toString();
    } catch {
      return null;
    }
  })();

  return (
    <form onSubmit={handleSubmit} noValidate className={cn('space-y-5', className)} aria-label="Créer un bien">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700 dark:bg-navy-400/10 dark:text-navy-200">
          <Building2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-xl font-semibold leading-tight text-ink">Créer un bien</h2>
          <p className="mt-0.5 text-sm text-ink-muted">
            Le bien est enregistré en brouillon puis publié depuis la liste.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="property-title" label="Titre du bien" required error={errors.title}>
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

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="property-type" label="Type de bien">
          <select
            id="property-type"
            className="field-input"
            value={values.propertyType}
            onChange={(event) => setField('propertyType', event.target.value)}
            disabled={isSubmitting}
          >
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </Field>
        <Field id="property-total-tokens" label="Nombre total de parts" required error={errors.totalTokens}>
          <input
            id="property-total-tokens"
            className="field-input"
            inputMode="numeric"
            value={values.totalTokens}
            onChange={(event) => setField('totalTokens', event.target.value.replace(/[^\d]/g, ''))}
            placeholder="Ex. 1000"
            aria-invalid={Boolean(errors.totalTokens)}
            aria-describedby={errors.totalTokens ? 'property-total-tokens-error' : undefined}
            disabled={isSubmitting}
          />
        </Field>
        <Field
          id="property-price"
          label="Prix par part"
          required
          error={errors.price}
          hint={`en ${env.paymentTokenSymbol}`}
        >
          <div className="relative">
            <input
              id="property-price"
              className="field-input pr-16"
              inputMode="decimal"
              value={values.price}
              onChange={(event) => setField('price', event.target.value)}
              placeholder="Ex. 250"
              aria-invalid={Boolean(errors.price)}
              aria-describedby={errors.price ? 'property-price-error' : 'property-price-hint'}
              disabled={isSubmitting}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-ink-subtle">
              {env.paymentTokenSymbol}
            </span>
          </div>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
        <Field id="property-description" label="Description" hint="Présentez le bien, son emplacement et son potentiel locatif.">
          <textarea
            id="property-description"
            className="field-input h-24 resize-y py-2.5"
            value={values.description}
            onChange={(event) => setField('description', event.target.value)}
            placeholder="Description du bien…"
            disabled={isSubmitting}
            maxLength={2000}
          />
        </Field>
        <Field id="property-yield" label="Rendement indicatif" error={errors.yieldPercent} hint="Optionnel, en %">
          <div className="relative">
            <input
              id="property-yield"
              className="field-input pr-9"
              inputMode="decimal"
              value={values.yieldPercent}
              onChange={(event) => setField('yieldPercent', event.target.value)}
              placeholder="Ex. 6,4"
              aria-invalid={Boolean(errors.yieldPercent)}
              aria-describedby={errors.yieldPercent ? 'property-yield-error' : 'property-yield-hint'}
              disabled={isSubmitting}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-ink-subtle">
              %
            </span>
          </div>
        </Field>
      </div>

      {/* Upload d'image simulé */}
      <div>
        <p className="field-label">Photo principale</p>
        {image ? (
          <div className="overflow-hidden rounded-xl border border-line bg-raised">
            <SafeImage src={image.dataUrl} alt={`Aperçu de ${image.name}`} className="aspect-[16/9] w-full" />
            <div className="space-y-3 p-3">
              {isUploading ? (
                <div>
                  <p className="mb-1.5 flex justify-between text-xs font-medium text-ink-muted">
                    <span className="truncate">Envoi de {image.name}…</span>
                    <span className="tabular-nums">{uploadProgress} %</span>
                  </p>
                  <ProgressBar value={uploadProgress} size="sm" label="Progression de l'upload" />
                </div>
              ) : (
                <p className="text-xs text-ink-muted">
                  Image prête : <span className="font-medium text-ink">{image.name}</span>
                </p>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                leftIcon={Trash2}
                onClick={clearUpload}
                disabled={isSubmitting}
              >
                Retirer l'image
              </Button>
            </div>
          </div>
        ) : (
          <label
            htmlFor="property-image"
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-subtle/40 px-4 py-8 text-center transition-colors duration-150 hover:border-brand-emerald-400 hover:bg-brand-emerald-50/40 focus-within:ring-2 focus-within:ring-brand-emerald dark:hover:bg-brand-emerald-500/5"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-raised text-brand-emerald-700 shadow-soft dark:text-brand-emerald-300">
              <UploadCloud className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold text-ink">Téléverser une image</span>
            <span className="text-xs text-ink-subtle">JPG, PNG ou WebP · 5 Mo maximum · 16:9 conseillé</span>
            <input
              ref={fileInputRef}
              id="property-image"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleFile}
              disabled={isSubmitting}
            />
          </label>
        )}
      </div>

      {estimatedTotal ? (
        <p className="rounded-xl border border-line bg-subtle/60 px-3.5 py-2.5 text-xs text-ink-muted">
          Valorisation indicative du bien :{' '}
          <strong className="font-semibold text-ink">{formatCurrency(estimatedTotal)}</strong>{' '}
          ({totalTokensNumber} parts × {formatCurrency(values.price ? (() => {
            try {
              return parseTokenAmount(values.price, env.paymentTokenDecimals);
            } catch {
              return '0';
            }
          })() : '0')})
        </p>
      ) : null}

      <p className="flex items-start gap-2 rounded-xl border border-navy-200 bg-navy-50 p-3 text-xs leading-relaxed text-navy-800 dark:border-navy-400/25 dark:bg-navy-400/10 dark:text-navy-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        Le bien sera créé en brouillon. Publiez-le depuis la liste pour le rendre visible dans la
        marketplace.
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
            setValues(INITIAL_VALUES);
            setErrors({});
            setSubmitError(null);
            clearUpload();
          }}
          disabled={isSubmitting}
        >
          Réinitialiser
        </Button>
        <Button
          type="submit"
          leftIcon={ImagePlus}
          loading={isSubmitting}
          loadingText="Création en cours…"
          disabled={isUploading}
        >
          Créer le bien
        </Button>
      </div>
    </form>
  );
}

export default CreatePropertyForm;



