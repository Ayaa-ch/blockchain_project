import { useState } from 'react';
import { ExternalLink, ShieldCheck, Wallet } from 'lucide-react';
import env from '@/config/env.js';
import { useWallet } from '@/hooks/useWallet.js';
import { ERROR_CODES } from '@/services';
import { cn } from '@/lib/cn.js';
import { Button } from '@/components/ui/Button.jsx';
import { Modal } from '@/components/ui/Modal.jsx';
import { WalletErrorIllustration } from '@/components/illustrations/Illustrations.jsx';

/**
 * Bouton de connexion du wallet.
 * Si aucun wallet n'est détecté (ou si la connexion échoue avec WALLET_NOT_INSTALLED),
 * une modale propose d'installer MetaMask.
 */
export function ConnectWalletButton({
  size = 'md',
  variant = 'primary',
  fullWidth = false,
  className,
  label = 'Connecter mon wallet',
  showIcon = true,
}) {
  const { data, connect, isConnecting } = useWallet();
  const [installModalOpen, setInstallModalOpen] = useState(false);

  const handleClick = async () => {
    if (!data.isAvailable) {
      setInstallModalOpen(true);
      return;
    }
    const result = await connect();
    if (result?.error?.code === ERROR_CODES.WALLET_NOT_INSTALLED) {
      setInstallModalOpen(true);
    }
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        fullWidth={fullWidth}
        className={cn(className)}
        loading={isConnecting}
        loadingText="Connexion…"
        leftIcon={showIcon ? Wallet : undefined}
        onClick={handleClick}
      >
        {label}
      </Button>

      <Modal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        title="MetaMask n'est pas détecté"
        description="Installez une extension de wallet compatible Ethereum pour investir sur Valorim."
        footer={
          <>
            <Button variant="secondary" onClick={() => setInstallModalOpen(false)}>
              Fermer
            </Button>
            <Button
              href={env.walletInstallUrl}
              target="_blank"
              rel="noopener noreferrer"
              rightIcon={ExternalLink}
            >
              Installer MetaMask
            </Button>
          </>
        }
      >
        <div className="flex flex-col items-center text-center">
          <div className="w-full max-w-[240px]" aria-hidden="true">
            <WalletErrorIllustration />
          </div>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-muted">
            Aucun wallet n'a été trouvé dans ce navigateur. MetaMask est l'extension la plus
            répandue : une fois installée, rechargez la page puis reconnectez-vous.
          </p>
          <p className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-subtle/70 p-3 text-left text-xs leading-relaxed text-ink-muted">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-brand-emerald-600 dark:text-brand-emerald-400"
              aria-hidden="true"
            />
            <span>
              Valorim ne demande jamais votre phrase de récupération. Gardez-la secrète.
            </span>
          </p>
        </div>
      </Modal>
    </>
  );
}

export default ConnectWalletButton;
