import { AlertTriangle } from 'lucide-react';
import { useWallet } from '@/hooks/useWallet.js';
import { cn } from '@/lib/cn.js';

/**
 * Bandeau d'information affiché lorsque les contrats sont en pause :
 * les opérations d'achat, de vente, de dépôt et de réclamation sont suspendues.
 */
export function ContractPausedBanner({ className }) {
  const wallet = useWallet();
  if (!wallet.data.contractPaused) return null;

  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-2.5 rounded-xl border border-brand-warning-200 bg-brand-warning-50 p-3.5 text-sm leading-relaxed text-brand-warning-800 dark:border-brand-warning-500/25 dark:bg-brand-warning-500/10 dark:text-brand-warning-200',
        className,
      )}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>
        <span className="font-semibold">Contrats en pause.</span> Les achats, ventes, dépôts et
        réclamations sont temporairement suspendus par l’administrateur.
      </p>
    </div>
  );
}

export default ContractPausedBanner;
