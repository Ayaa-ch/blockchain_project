import { ArrowLeft, Compass, LayoutDashboard, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/Button.jsx';
import { NotFoundIllustration } from '@/components/illustrations/Illustrations.jsx';

/**
 * Page 404 : route inconnue.
 */
export function NotFound() {
  return (
    <div className="container-page flex flex-col items-center py-14 text-center sm:py-20">
      <div className="w-full max-w-[300px] select-none" aria-hidden="true">
        <NotFoundIllustration />
      </div>
      <p className="eyebrow mt-8">Erreur 404</p>
      <h1 className="mt-2 max-w-xl font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Cette page a pris la clé des champs
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted sm:text-base">
        La page que vous cherchez n'existe pas, a été déplacée ou n'est plus disponible. Revenons
        sur un chemin connu…
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button to="/" leftIcon={ArrowLeft} size="lg">
          Retour à l'accueil
        </Button>
        <Button to="/marketplace" variant="secondary" leftIcon={Compass} size="lg">
          Explorer la marketplace
        </Button>
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
        <Button to="/dashboard" variant="link" leftIcon={LayoutDashboard} size="sm">
          Tableau de bord
        </Button>
        <Button to="/portfolio" variant="link" leftIcon={Wallet} size="sm">
          Mon portefeuille
        </Button>
      </div>
    </div>
  );
}

export default NotFound;
