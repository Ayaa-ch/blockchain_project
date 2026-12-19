import { Link } from 'react-router-dom';
import { Check, ShieldAlert } from 'lucide-react';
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
  { to: '/#faq', label: 'Questions fréquentes' },
];

const GOOD_TO_KNOW = [
  'Des parts à partir de quelques rUSD, sans frais cachés.',
  'Des revenus locatifs versés directement dans votre wallet.',
  'Chaque bien est sélectionné et documenté par nos équipes.',
];

const linkClass =
  'inline-flex min-h-10 items-center rounded-md text-sm text-navy-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald';

const columnTitleClass =
  'text-xs font-semibold uppercase tracking-[0.16em] text-white';

/** Pied de page : marque, navigation secondaire, bon à savoir et mentions. */
export function Footer({ className }) {
  const year = new Date().getFullYear();

  return (
    <footer className={cn('bg-navy-950 text-navy-200', className)}>
      <div className="container-page py-14 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <div>
            <Logo tone="light" />
            <p className="mt-4 font-display text-lg leading-snug text-brand-gold-300">
              {env.appTagline}
            </p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-navy-300">
              Valorim rend l'immobilier accessible à tous : investissez dans des biens
              sélectionnés, percevez vos loyers et suivez votre portefeuille en toute
              transparence.
            </p>
          </div>

          <nav aria-label="Plateforme">
            <h2 className={columnTitleClass}>Plateforme</h2>
            <ul className="mt-4 flex flex-col gap-1">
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
            <ul className="mt-4 flex flex-col gap-1">
              {RESOURCE_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className={columnTitleClass}>Bon à savoir</h2>
            <ul className="mt-4 space-y-3">
              {GOOD_TO_KNOW.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-navy-300"
                >
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-emerald-400"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5">
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-brand-gold-400"
            aria-hidden="true"
          />
          <p className="text-xs leading-relaxed text-navy-300 sm:text-sm">
            <span className="font-semibold text-white">Avertissement sur les risques : </span>
            investir dans l'immobilier fractionné comporte un risque de perte en capital et
            d'illiquidité. Les performances passées ne préjugent pas des performances futures.
            Valorim ne fournit pas de conseil en investissement : vérifiez que cette solution
            correspond à votre situation.
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-navy-300 sm:flex-row sm:items-center sm:justify-between">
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
