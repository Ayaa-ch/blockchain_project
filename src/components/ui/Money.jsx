import env from '../../config/env.js';
import { formatTokenAmount } from '../../services/index.js';
import { cn } from '../../lib/cn.js';

/**
 * Montant monétaire : chiffres tabulaires et symbole du token de paiement
 * (toujours issu de VITE_PAYMENT_TOKEN_SYMBOL), plus petit et discret.
 *
 * @param {{
 *   raw: string|number|bigint,
 *   decimals?: number,
 *   maximumFractionDigits?: number,
 *   className?: string,
 *   symbolClassName?: string,
 *   showSymbol?: boolean,
 *   layout?: 'inline'|'stacked'
 * }} props
 */
export function Money({
  raw,
  decimals = env.paymentTokenDecimals,
  maximumFractionDigits = 2,
  className,
  symbolClassName,
  showSymbol = true,
  layout = 'inline',
}) {
  return (
    <span
      className={cn(
        'amount inline-flex items-baseline gap-1',
        layout === 'stacked' && 'flex-col items-start gap-0',
        className,
      )}
    >
      <span>{formatTokenAmount(raw, decimals, { maximumFractionDigits })}</span>
      {showSymbol ? (
        <span
          className={cn(
            'text-[0.55em] font-semibold tracking-wide text-ink-subtle',
            symbolClassName,
          )}
        >
          {env.paymentTokenSymbol}
        </span>
      ) : null}
    </span>
  );
}

export default Money;
