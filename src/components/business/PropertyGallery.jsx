import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Modal } from '@/components/ui/Modal.jsx';
import { SafeImage } from '@/components/ui/SafeImage.jsx';
import { cn } from '@/lib/cn.js';

const FALLBACK_IMAGE = '/images/placeholder-property.svg';

/** Bouton fléché circulaire superposé à une photo. */
function GalleryArrow({ direction, onClick, className }) {
  const Icon = direction === 'prev' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction === 'prev' ? 'Photo précédente' : 'Photo suivante'}
      className={cn(
        'absolute top-1/2 z-10 -translate-y-1/2 rounded-full bg-navy-950/60 p-2.5 text-white backdrop-blur-sm transition-colors duration-150 hover:bg-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald',
        direction === 'prev' ? 'left-3' : 'right-3',
        className,
      )}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

/**
 * Galerie photo d'un bien : grande image cliquable, flèches, compteur,
 * miniatures et lightbox plein écran (navigation clavier ← / →).
 *
 * @param {{images?: string[], title?: string, className?: string}} props
 */
export function PropertyGallery({ images, title, className }) {
  const safeImages = useMemo(() => {
    const list = (Array.isArray(images) ? images : []).filter(
      (src) => typeof src === 'string' && src.trim() !== '',
    );
    return list.length > 0 ? list : [FALLBACK_IMAGE];
  }, [images]);

  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);

  const imagesKey = safeImages.join('|');

  useEffect(() => {
    setIndex(0);
  }, [imagesKey]);

  const count = safeImages.length;
  const current = Math.min(Math.max(index, 0), count - 1);
  const currentSrc = safeImages[current];
  const alt = title ? `${title} — photo ${current + 1}` : `Photo ${current + 1}`;

  const goTo = useCallback(
    (next) => {
      setIndex(((next % count) + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goTo(current + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goTo(current - 1);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, current, goTo]);

  return (
    <div className={cn('space-y-3', className)}>
      <div className="group relative overflow-hidden rounded-2xl border border-line bg-subtle">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Agrandir la photo"
          className="block w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <SafeImage
            src={currentSrc}
            alt={alt}
            eager
            className="aspect-[16/9] w-full"
            imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        </button>
        {count > 1 ? (
          <>
            <GalleryArrow direction="prev" onClick={() => goTo(current - 1)} />
            <GalleryArrow direction="next" onClick={() => goTo(current + 1)} />
          </>
        ) : null}
        <span className="absolute bottom-3 right-3 rounded-full bg-navy-950/70 px-2.5 py-1 text-xs font-semibold tabular-nums text-white backdrop-blur-sm">
          {current + 1} / {count}
        </span>
      </div>

      {count > 1 ? (
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {safeImages.map((src, thumbIndex) => {
            const active = thumbIndex === current;
            return (
              <button
                key={`${src}-${thumbIndex}`}
                type="button"
                onClick={() => setIndex(thumbIndex)}
                aria-label={`Afficher la photo ${thumbIndex + 1}`}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'overflow-hidden rounded-xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
                  active
                    ? 'border-brand-emerald-500 ring-1 ring-brand-emerald-500'
                    : 'border-line opacity-80 hover:opacity-100',
                )}
              >
                <SafeImage
                  src={src}
                  alt={title ? `${title} — miniature ${thumbIndex + 1}` : `Miniature ${thumbIndex + 1}`}
                  className="aspect-[4/3] w-full"
                />
              </button>
            );
          })}
        </div>
      ) : null}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="screen"
        hideHeader
        panelClassName="border-white/10 bg-navy-950 sm:max-w-5xl"
        bodyClassName="p-0"
        closeLabel="Fermer la galerie"
      >
        <div className="relative bg-navy-950">
          <SafeImage
            src={currentSrc}
            alt={alt}
            eager
            className="h-[60vh] w-full bg-navy-950 sm:h-[70vh]"
            imgClassName="object-contain"
          />
          {count > 1 ? (
            <>
              <GalleryArrow direction="prev" onClick={() => goTo(current - 1)} />
              <GalleryArrow direction="next" onClick={() => goTo(current + 1)} />
            </>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-4 pt-3">
            <p className="min-w-0 truncate text-sm font-medium text-white">{title}</p>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-white">
              {current + 1} / {count}
            </span>
          </div>
          {count > 1 ? (
            <div className="grid grid-cols-4 gap-2 px-4 pb-4 sm:gap-3">
              {safeImages.map((src, thumbIndex) => (
                <button
                  key={`lightbox-${src}-${thumbIndex}`}
                  type="button"
                  onClick={() => setIndex(thumbIndex)}
                  aria-label={`Afficher la photo ${thumbIndex + 1}`}
                  aria-current={thumbIndex === current ? 'true' : undefined}
                  className={cn(
                    'overflow-hidden rounded-lg border transition-opacity duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald',
                    thumbIndex === current
                      ? 'border-brand-emerald-400'
                      : 'border-white/10 opacity-60 hover:opacity-100',
                  )}
                >
                  <SafeImage
                    src={src}
                    alt=""
                    className="aspect-[4/3] w-full bg-navy-900"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}

export default PropertyGallery;
