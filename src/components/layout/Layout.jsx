import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar.jsx';
import Footer from '@/components/layout/Footer.jsx';
import ScrollToTop from '@/components/layout/ScrollToTop.jsx';
import NetworkBanner from '@/components/wallet/NetworkBanner.jsx';

/**
 * Gabarit commun : en-tête collant (navigation + alerte réseau), contenu de la
 * route courante et pied de page. Le lien d'évitement permet d'aller directement
 * au contenu au clavier.
 */
export function Layout() {
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-raised focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-card focus:ring-2 focus:ring-brand-emerald"
      >
        Aller au contenu
      </a>

      <ScrollToTop />

      <header className="sticky top-0 z-40">
        <Navbar />
        <NetworkBanner />
      </header>

      <main id="contenu" key={pathname} className="page-enter flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

export default Layout;
