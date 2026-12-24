import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { cn } from '@/lib/cn.js';
import { useTheme } from '@/context/ThemeContext.jsx';
import { useWallet } from '@/hooks/useWallet.js';
import Logo from '@/components/ui/Logo.jsx';
import Skeleton from '@/components/ui/Skeleton.jsx';
import WalletBadge from '@/components/wallet/WalletBadge.jsx';
import ConnectWalletButton from '@/components/wallet/ConnectWalletButton.jsx';

const NAV_LINKS = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/marketplace', label: 'Marketplace' },
  { to: '/dashboard', label: 'Tableau de bord' },
  { to: '/portfolio', label: 'Portefeuille' },
];

const desktopLinkClass = ({ isActive }) =>
  cn(
    'inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald',
    isActive
      ? 'bg-brand-emerald-50 text-brand-emerald-800 shadow-xs ring-1 ring-inset ring-brand-emerald-200/80 dark:bg-brand-emerald-500/15 dark:text-brand-emerald-300 dark:ring-brand-emerald-500/25'
      : 'text-ink-muted hover:bg-subtle/70 hover:text-ink',
  );

const mobileLinkClass = ({ isActive }) =>
  cn(
    'flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald',
    isActive
      ? 'bg-brand-emerald-50 text-brand-emerald-800 shadow-xs ring-1 ring-inset ring-brand-emerald-200/80 dark:bg-brand-emerald-500/15 dark:text-brand-emerald-300 dark:ring-brand-emerald-500/25'
      : 'text-ink-muted hover:bg-subtle/70 hover:text-ink',
  );

/** Barre de navigation principale (desktop + panneau mobile repliable). */
export function Navbar({ className }) {
  const location = useLocation();
  const wallet = useWallet();
  const { isDark, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isConnected = Boolean(wallet.data?.address);
  const isAdmin = Boolean(isConnected && wallet.data?.isAdmin);
  const links = isAdmin
    ? [...NAV_LINKS, { to: '/admin', label: 'Administration', icon: ShieldCheck }]
    : NAV_LINKS;

  // Ferme le panneau mobile à chaque navigation.
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Ferme le panneau mobile sur Échap et au passage en desktop.
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    const media = window.matchMedia('(min-width: 1024px)');
    const handleMedia = (event) => {
      if (event.matches) setMobileOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    if (media.addEventListener) media.addEventListener('change', handleMedia);
    else media.addListener(handleMedia);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (media.removeEventListener) media.removeEventListener('change', handleMedia);
      else media.removeListener(handleMedia);
    };
  }, [mobileOpen]);

  return (
    <div className={cn('glass border-b border-line/60', className)}>
      <div className="container-page flex h-16 items-center justify-between gap-3 lg:h-[72px]">
        <Link
          to="/"
          aria-label="Valorim — Accueil"
          className="flex shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
        >
          <Logo />
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-1 lg:flex">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink key={link.to} to={link.to} end={link.end} className={desktopLinkClass}>
                {Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
                {link.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Activer le mode clair' : 'Activer le mode sombre'}
            title={isDark ? 'Activer le mode clair' : 'Activer le mode sombre'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-raised text-ink-muted transition-colors hover:border-navy-300 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald dark:hover:border-navy-500"
          >
            {isDark ? (
              <Sun className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Moon className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <div className="hidden items-center lg:flex">
            {wallet.isLoading ? (
              <Skeleton className="h-10 w-36 rounded-xl" />
            ) : isConnected ? (
              <WalletBadge />
            ) : (
              <ConnectWalletButton size="sm" />
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-raised text-ink transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-menu"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line/60 bg-raised/95 shadow-card backdrop-blur-md lg:hidden"
        >
          <div className="container-page space-y-4 py-4">
            <div>
              {wallet.isLoading ? (
                <Skeleton className="h-11 w-full rounded-xl" />
              ) : isConnected ? (
                <WalletBadge inline />
              ) : (
                <ConnectWalletButton fullWidth />
              )}
            </div>

            <nav aria-label="Navigation mobile" className="flex flex-col gap-0.5">
              {links.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.end}
                    onClick={() => setMobileOpen(false)}
                    className={mobileLinkClass}
                  >
                    {Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
                    {link.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default Navbar;
