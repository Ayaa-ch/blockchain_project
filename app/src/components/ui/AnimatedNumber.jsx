import { useEffect, useRef, useState } from 'react';
import { formatNumber } from '../../lib/format.js';

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

/**
 * Compteur animé (chiffres clés de l'accueil) déclenché à l'apparition dans le viewport.
 * Le texte final est rendu d'emblée (SEO / mouvement réduit), puis animé de 0 → valeur.
 *
 * @param {{value: number, decimals?: number, prefix?: string, suffix?: string, duration?: number, className?: string}} props
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = 1500,
  className,
}) {
  const ref = useRef(null);
  const [display, setDisplay] = useState(value);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      setDisplay(value);
      return undefined;
    }

    let frame = 0;
    let started = false;

    const run = () => {
      if (started) return;
      started = true;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        setDisplay(value * easeOutCubic(progress));
        if (progress < 1) frame = requestAnimationFrame(tick);
        else setDisplay(value);
      };
      setDisplay(0);
      frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimatedRef.current) {
            hasAnimatedRef.current = true;
            run();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.35 },
    );
    observer.observe(element);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, duration]);

  // Valeur ajustée après l'animation initiale (données rechargées) : afficher la nouvelle valeur.
  useEffect(() => {
    if (hasAnimatedRef.current) setDisplay(value);
  }, [value]);

  const formatted = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(display);

  return (
    <span ref={ref} className={className} aria-label={`${prefix}${formatNumber(value, { maximumFractionDigits: decimals })}${suffix}`}>
      <span aria-hidden="true">
        {prefix}
        {formatted}
        {suffix}
      </span>
    </span>
  );
}

export default AnimatedNumber;
