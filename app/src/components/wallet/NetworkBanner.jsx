import { AlertTriangle, ArrowLeftRight } from 'lucide-react';
import { useWallet } from '@/hooks/useWallet.js';
import { Button } from '@/components/ui/Button.jsx';

/**
 * Bandeau d'alerte affiché lorsque le wallet est connecté sur un autre réseau
 * que celui attendu par la plateforme. Propose le changement de réseau.
 */
export function NetworkBanner() {
  const { data, switchNetwork, isSwitching } = useWallet();
  const { address, network, isCorrectNetwork, expectedNetwork } = data;

  if (!address || isCorrectNetwork) return null;

  const expectedChainId = expectedNetwork?.chainId;

  return (
    <div
      role="alert"
      className="border-b border-brand-warning-300/70 bg-brand-warning-50 text-brand-warning-900 dark:border-brand-warning-500/30 dark:bg-brand-warning-500/10 dark:text-brand-warning-100"
    >
      <div className="container-page flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-warning-100 text-brand-warning-700 dark:bg-brand-warning-500/20 dark:text-brand-warning-300">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Mauvais réseau</p>
            <p className="mt-0.5 text-xs leading-relaxed opacity-90 sm:text-sm">
              Votre wallet est connecté sur {network?.name || 'un autre réseau'}. Basculez sur{' '}
              <strong>{expectedNetwork?.name}</strong>
              {expectedChainId ? ` (chain ID ${expectedChainId})` : ''} pour investir.
            </p>
          </div>
        </div>
        <Button
          variant="gold"
          size="sm"
          className="shrink-0 self-start sm:self-auto"
          loading={isSwitching}
          loadingText="Changement…"
          leftIcon={ArrowLeftRight}
          onClick={() => switchNetwork()}
        >
          Changer de réseau
        </Button>
      </div>
    </div>
  );
}

export default NetworkBanner;
