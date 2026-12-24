import { ExternalLink, ShieldCheck } from 'lucide-react';
import env from '@/config/env.js';
import { useWallet } from '@/hooks/useWallet.js';
import { cn } from '@/lib/cn.js';
import { Card } from '@/components/ui/Card.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { ConnectWalletButton } from '@/components/wallet/ConnectWalletButton.jsx';
import { WalletConnectIllustration } from '@/components/illustrations/Illustrations.jsx';

/**
 * Protège une page privée : squelettes pendant l'initialisation du wallet,
 * invitation à se connecter sinon, contenu une fois le wallet connecté.
 */
export function WalletGuard({
  children,
  title = 'Connectez votre wallet pour continuer',
  description = 'Votre tableau de bord, votre portefeuille et vos revenus sont liés à votre wallet. Connectez-le pour y accéder.',
  className,
}) {
  const wallet = useWallet();

  if (wallet.isLoading) {
    return (
      <div className={cn('container-page py-10', className)} aria-busy="true" aria-label="Chargement du wallet">
        <div className="mx-auto max-w-xl rounded-2xl border border-line bg-raised p-6 shadow-soft sm:p-8">
          <Skeleton className="mx-auto h-40 w-full max-w-[280px] rounded-2xl" />
          <Skeleton className="mx-auto mt-6 h-6 w-2/3" />
          <Skeleton className="mx-auto mt-3 h-4 w-full" />
          <Skeleton className="mx-auto mt-2 h-4 w-4/5" />
          <Skeleton className="mt-6 h-11 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!wallet.data.address) {
    return (
      <div className={cn('container-page py-10 sm:py-14', className)}>
        <Card className="mx-auto max-w-xl p-6 text-center shadow-card sm:p-8">
          <div className="mx-auto w-full max-w-[260px] select-none" aria-hidden="true">
            <WalletConnectIllustration />
          </div>
          <h2 className="mt-5 font-display text-2xl font-semibold text-ink">{title}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
            {description}
          </p>
          <div className="mt-6">
            {wallet.data.isAvailable ? (
              <ConnectWalletButton size="lg" fullWidth />
            ) : (
              <div className="space-y-3">
                <p className="rounded-xl border border-brand-warning-200 bg-brand-warning-50 p-3 text-xs leading-relaxed text-brand-warning-800 dark:border-brand-warning-500/25 dark:bg-brand-warning-500/10 dark:text-brand-warning-200">
                  Aucun wallet n'a été détecté dans ce navigateur. Installez MetaMask pour
                  continuer.
                </p>
                <Button
                  href={env.walletInstallUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  rightIcon={ExternalLink}
                  fullWidth
                >
                  Installer MetaMask
                </Button>
              </div>
            )}
          </div>
          <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-ink-subtle">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-emerald-600 dark:text-brand-emerald-400" aria-hidden="true" />
            Votre wallet reste sous votre contrôle : aucune donnée privée n'est stockée.
          </p>
        </Card>
      </div>
    );
  }

  return children;
}

export default WalletGuard;
