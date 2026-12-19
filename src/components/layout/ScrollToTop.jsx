import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Remonte la page à chaque changement de route et fait défiler vers l'ancre
 * demandée (`#section`) une fois le rendu terminé.
 */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const timer = window.setTimeout(() => {
        let id = hash.slice(1);
        try {
          id = decodeURIComponent(id);
        } catch {
          /* hash non encodé : on garde la valeur brute */
        }
        const target = document.getElementById(id);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
      return () => window.clearTimeout(timer);
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    return undefined;
  }, [pathname, hash]);

  return null;
}

export default ScrollToTop;
