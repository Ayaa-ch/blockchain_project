import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Coins,
  Copy,
  ExternalLink,
  LogOut,
  Wallet,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { explorerAddressUrl } from '@/config/env.js';
import env from '@/config/env.js';
import { useWallet } from '@/hooks/useWallet.js';
import { useToast } from '@/context/ToastContext.jsx';
import {
  formatCurrency,
  getErrorMessage,
  parseTokenAmount,
  shortenAddress,
  walletService,
} from '@/services';
import { cn } from '@/lib/cn.js';
import { Button } from '@/components/ui/Button.jsx';
import { Badge } from '@/components/ui/Badge.jsx';

/**
 * Pastille du wallet connecté : adresse raccourcie, solde, réseau et menu
 * copier / explorer / obtenir des MRI de test / déconnecter.
 * `inline` affiche la version statique (menu mobile).
 */
export function WalletBadge({ inline = false, className }) {
  const { data, disconnect, refreshBalance } = useWallet();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [minting, setMinting] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointer = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  if (!data.address) return null;

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(data.address);
      setCopied(true);
      toast.success('Adresse copiée', 'Vous pouvez la coller dans votre wallet.');
    } catch {
      toast.error('Copie impossible', 'Sélectionnez l’adresse manuellement.');
    }
  };

  const mintTestTokens = async () => {
    if (minting) return;
    setMinting(true);
    try {
      await walletService.mintTestTokens(parseTokenAmount('1000', env.paymentTokenDecimals));
      await refreshBalance?.();
      toast.success('MRI de test reçus', '1 000 MRI ont été ajoutés à votre wallet de démonstration.');
    } catch (error) {
      toast.error('Création impossible', getErrorMessage(error));
    } finally {
      setMinting(false);
    }
  };

  const networkBadge = (
    <Badge
      variant={data.isCorrectNetwork ? 'emerald' : 'warning'}
      size="sm"
      icon={data.isCorrectNetwork ? Wifi : WifiOff}
    >
      {data.network?.name || 'Réseau inconnu'}
    </Badge>
  );

  if (inline) {
    return (
      <div className={cn('rounded-xl border border-line bg-subtle/60 p-3', className)}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
            <Wallet className="h-4 w-4 text-brand-emerald-600 dark:text-brand-emerald-400" aria-hidden="true" />
            {shortenAddress(data.address)}
          </span>
          {networkBadge}
        </div>
        <p className="mt-1 break-all text-xs text-ink-subtle">{data.address}</p>
        <p className="mt-2 text-sm font-medium tabular-nums text-ink">
          {data.tokenBalanceRaw !== null ? formatCurrency(data.tokenBalanceRaw) : 'Solde indisponible'}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Button variant="secondary" size="xs" leftIcon={copied ? Check : Copy} onClick={copyAddress}>
            {copied ? 'Copié' : 'Copier'}
          </Button>
          <Button
            variant="secondary"
            size="xs"
            href={explorerAddressUrl(data.address) || '#'}
            target="_blank"
            rel="noopener noreferrer"
            leftIcon={ExternalLink}
          >
            Explorer
          </Button>
          <Button variant="ghost" size="xs" leftIcon={LogOut} onClick={() => disconnect()}>
            Quitter
          </Button>
        </div>
        <Button
          variant="secondary"
          size="xs"
          fullWidth
          leftIcon={Coins}
          loading={minting}
          loadingText="Création…"
          onClick={mintTestTokens}
          className="mt-2"
        >
          Obtenir des MRI de test
        </Button>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Wallet ${shortenAddress(data.address)}, solde ${data.tokenBalanceRaw !== null ? formatCurrency(data.tokenBalanceRaw) : 'indisponible'}. Ouvrir le menu.`}
        className="inline-flex h-10 items-center gap-2.5 rounded-xl border border-line bg-raised pl-2 pr-3 text-sm shadow-soft transition-colors duration-150 hover:border-navy-300 hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald dark:hover:border-navy-500"
      >
        <span
          className={cn(
            'flex h-7 w-7 items-center justify-center rounded-full',
            data.isCorrectNetwork
              ? 'bg-brand-emerald-100 text-brand-emerald-700 dark:bg-brand-emerald-500/15 dark:text-brand-emerald-300'
              : 'bg-brand-warning-100 text-brand-warning-700 dark:bg-brand-warning-500/15 dark:text-brand-warning-300',
          )}
          aria-hidden="true"
        >
          <Wallet className="h-3.5 w-3.5" />
        </span>
        <span className="flex flex-col items-start leading-tight">
          <span className="text-xs font-semibold text-ink">{shortenAddress(data.address)}</span>
          <span className="text-2xs font-medium tabular-nums text-ink-subtle">
            {data.tokenBalanceRaw !== null ? formatCurrency(data.tokenBalanceRaw) : '—'}
          </span>
        </span>
        <ChevronDown
          className={cn('h-4 w-4 text-ink-subtle transition-transform duration-150', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Menu du wallet"
          className="absolute right-0 z-50 mt-2 w-[19rem] max-w-[calc(100vw-2rem)] animate-fade-in-scale rounded-2xl border border-line bg-raised p-3 shadow-float"
        >
          <div className="rounded-xl bg-subtle/70 p-3">
            <div className="flex items-center justify-between gap-2">{networkBadge}</div>
            <p className="mt-2 break-all text-xs font-medium text-ink-muted">{data.address}</p>
            <p className="mt-2 text-xs text-ink-subtle">Solde disponible</p>
            <p className="font-display text-xl font-semibold tabular-nums text-ink">
              {data.tokenBalanceRaw !== null ? formatCurrency(data.tokenBalanceRaw) : 'Indisponible'}
            </p>
          </div>
          <div className="mt-2 flex flex-col">
            <button
              type="button"
              role="menuitem"
              onClick={copyAddress}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
            >
              {copied ? <Check className="h-4 w-4 text-brand-emerald-600" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              {copied ? 'Adresse copiée' : "Copier l'adresse"}
            </button>
            <a
              role="menuitem"
              href={explorerAddressUrl(data.address) || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Voir sur l'explorateur
            </a>
            <button
              type="button"
              role="menuitem"
              onClick={mintTestTokens}
              disabled={minting}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald disabled:opacity-50"
            >
              <Coins className="h-4 w-4" aria-hidden="true" />
              {minting ? 'Création des MRI…' : 'Obtenir des MRI de test'}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                disconnect();
              }}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-brand-danger-700 transition-colors hover:bg-brand-danger-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald dark:text-brand-danger-300 dark:hover:bg-brand-danger-500/10"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Déconnecter
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default WalletBadge;
