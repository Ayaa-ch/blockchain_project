import { useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '../../lib/cn.js';

/**
 * Image robuste :
 * - chargement paresseux par défaut (`eager` pour les images au-dessus de la ligne de flottaison) ;
 * - effet « blur-up » pendant le chargement ;
 * - repli sur une illustration locale si l'image échoue ;
 * - jamais d'image distante : toutes les sources sont locales (/images/...).
 */
export function SafeImage({
  src,
  alt = '',
  className,
  imgClassName,
  fallback = null,
  eager = false,
  sizes,
  width,
  height,
  onClick,
}) {
  const [status, setStatus] = useState('loading'); // 'loading' | 'loaded' | 'error'
  const imgRef = useRef(null);

  useEffect(() => {
    setStatus(src ? 'loading' : 'error');
  }, [src]);

  // Image déjà présente dans le cache navigateur au montage
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && status === 'loading') {
      setStatus('loaded');
    }
  }, [src, status]);

  const showFallback = !src || status === 'error';

  return (
    <div className={cn('relative overflow-hidden bg-subtle', className)}>
      {!showFallback ? (
        <>
          {status === 'loading' ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 animate-pulse bg-gradient-to-br from-navy-100 via-subtle to-navy-200/70 dark:from-navy-800 dark:via-navy-900 dark:to-navy-800"
            />
          ) : null}
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            width={width}
            height={height}
            sizes={sizes}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            fetchpriority={eager ? 'high' : undefined}
            draggable="false"
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('error')}
            onClick={onClick}
            className={cn(
              'h-full w-full object-cover transition-[filter,opacity,transform] duration-500 ease-out',
              status === 'loaded'
                ? 'scale-100 opacity-100 blur-0'
                : 'scale-105 opacity-90 blur-md',
              imgClassName,
            )}
          />
        </>
      ) : fallback ? (
        fallback
      ) : (
        <div
          role="img"
          aria-label={alt || 'Illustration de remplacement'}
          className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-navy-100 via-navy-50 to-brand-emerald-50 text-navy-500 dark:from-navy-800 dark:via-navy-900 dark:to-navy-800 dark:text-navy-300"
        >
          <ImageOff className="h-8 w-8" aria-hidden="true" />
          <span className="px-3 text-center text-xs font-medium">
            {alt || 'Image indisponible'}
          </span>
        </div>
      )}
    </div>
  );
}

export default SafeImage;
