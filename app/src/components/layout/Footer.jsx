import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn.js';
import { env } from '@/config/env.js';
import Logo from '@/components/ui/Logo.jsx';

const PLATFORM_LINKS = [
  { to: '/', label: 'Accueil' },
  { to: '/marketplace', label: 'Marketplace' },
  { to: '/dashboard', label: 'Tableau de bord' },
  { to: '/portfolio', label: 'Portefeuille' },
  { to: '/admin', label: 'Administration' },
];

const RESOURCE_LINKS = [
  { to: '/#biens-a-la-une', label: 'Biens à la une' },
  { to: '/#comment-ca-marche', label: 'Comment ça marche' },
  { to: '/#engagements', label: 'Nos engagements' },
];

const linkClass =
  'inline-flex min-h-8 items-center rounded-md text-sm text-navy-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald';

const columnTitleClass = 'text-xs font-semibold uppercase tracking-[0.16em] text-white';

/** Pied de page : marque, navigation secondaire et mentions. */
export function Footer({ className }) {
  const year = new Date().getFullYear();

  return (
    <footer className={cn('bg-navy-950 text-navy-200', className)}>
      <div className="container-page py-8 lg:py-10">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          <div>
            <Logo tone="light" iconClassName="h-7 w-7" textClassName="text-lg" />
            <p className="mt-3 font-display text-sm leading-snug text-brand-gold-300">
              {env.appTagline}
            </p>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-navy-300">
              L’immobilier premium, accessible dès la première part, avec des loyers suivis en toute
              transparence.
            </p>
          </div>

          <nav aria-label="Plateforme">
            <h2 className={columnTitleClass}>Plateforme</h2>
            <ul className="mt-2 flex flex-col">
              {PLATFORM_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Ressources">
            <h2 className={columnTitleClass}>Ressources</h2>
            <ul className="mt-2 flex flex-col">
              {RESOURCE_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-4 text-xs text-navy-300 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Valorim. Tous droits réservés.</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span>Construit sur Ethereum · Réseau {env.chainName}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
