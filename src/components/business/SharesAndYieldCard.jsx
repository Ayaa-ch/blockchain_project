import { Info } from 'lucide-react';
import { formatNumber, formatPercent } from '@/services';
import { Card, CardHeader } from '@/components/ui/Card.jsx';
import { Gauge } from '@/components/ui/Gauge.jsx';

/**
 * Rendement attendu, jauge des parts restantes et répartition des détenteurs
 * en pourcentages uniquement (jamais d'adresses).
 */
export function SharesAndYieldCard({ property, myBalance = '0', isConnected = false, className }) {
  const total = Math.max(1, Number(property?.totalTokens) || 0);
  const sold = Math.max(0, Number(property?.soldTokens) || 0);
  const available = Math.max(0, Number(property?.availableTokens) || 0);
  const soldPercent = Math.min(100, (sold / total) * 100);
  const availablePercent = Math.max(0, 100 - soldPercent);
  const myPercent = Math.min(soldPercent, (Math.max(0, Number(myBalance) || 0) / total) * 100);
  const yieldPercent = Number(property?.expectedYieldPercent) || 0;

  return (
    <Card className={className ? `${className} p-5 sm:p-6` : 'p-5 sm:p-6'}>
      <CardHeader
        title="Rendement & détention"
        description="Indicateurs du bien et répartition des parts en pourcentages."
      />

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-line/60 bg-subtle/30 p-3">
          <Gauge
            value={yieldPercent}
            max={10}
            display={formatPercent(yieldPercent, 1)}
            sublabel="sur 10 % max."
            tone="gold"
            label="Rendement attendu"
          />
        </div>
        <div className="rounded-2xl border border-line/60 bg-subtle/30 p-3">
          <Gauge
            value={availablePercent}
            display={formatPercent(availablePercent, 0)}
            sublabel={`${formatNumber(available)} parts`}
            tone="emerald"
            label="Parts restantes"
          />
        </div>
      </div>

      <div className="mt-5">
        <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
          Répartition des parts
        </p>
        <div
          className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-subtle"
          role="img"
          aria-label={`Répartition : ${formatPercent(soldPercent, 0)} détenues par les investisseurs, dont ${formatPercent(myPercent, 2)} pour vous, ${formatPercent(availablePercent, 0)} disponibles`}
        >
          <span className="h-full bg-brand-indigo-500" style={{ width: `${Math.max(0, soldPercent - myPercent)}%` }} />
          <span className="h-full bg-brand-emerald-500" style={{ width: `${myPercent}%` }} />
          <span className="h-full bg-line" style={{ width: `${availablePercent}%` }} />
        </div>
        <ul className="mt-3 space-y-1.5 text-xs">
          <li className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-ink-muted">
              <span className="h-2 w-2 rounded-full bg-brand-indigo-500" aria-hidden="true" />
              Détenues par les investisseurs
            </span>
            <span className="amount font-semibold text-ink">{formatPercent(soldPercent, 1)}</span>
          </li>
          <li className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-ink-muted">
              <span className="h-2 w-2 rounded-full bg-brand-emerald-500" aria-hidden="true" />
              Dont vous
            </span>
            <span className="amount font-semibold text-brand-emerald-700 dark:text-brand-emerald-300">
              {isConnected ? formatPercent(myPercent, 2) : '—'}
            </span>
          </li>
          <li className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-ink-muted">
              <span className="h-2 w-2 rounded-full bg-line" aria-hidden="true" />
              Encore disponibles
            </span>
            <span className="amount font-semibold text-ink">{formatPercent(availablePercent, 1)}</span>
          </li>
        </ul>
        {!isConnected ? (
          <p className="mt-3 flex items-start gap-1.5 text-2xs leading-relaxed text-ink-subtle">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Connectez votre wallet pour voir la part que vous détenez.
          </p>
        ) : null}
      </div>
    </Card>
  );
}

export default SharesAndYieldCard;
