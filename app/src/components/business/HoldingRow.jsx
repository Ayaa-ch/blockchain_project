import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/Button.jsx';
import { Card } from '@/components/ui/Card.jsx';
import { ProgressBar } from '@/components/ui/ProgressBar.jsx';
import { SafeImage } from '@/components/ui/SafeImage.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { ClaimIncomeButton } from '@/components/business/ClaimIncomeButton.jsx';
import { cn } from '@/lib/cn.js';
import { formatCurrency, formatEthAmount, formatNumber, formatPercent, multiplyRaw } from '@/services/index.js';

/** Conversion tolérante d'un montant brut en BigInt. */
function toBigInt(value) {
  try {
    return BigInt(value ?? '0');
  } catch {
    return 0n;
  }
}

/** Valeurs dérivées d'une ligne de portefeuille. */
function computeHolding(holding, claimableRaw) {
  const property = holding?.property;
  if (!property) return null;
  const balance = holding.balance ?? '0';
  const ownershipPercent = Number(holding.ownershipPercent) || 0;
  return {
    property,
    balance,
    ownershipPercent,
    valueRaw: multiplyRaw(property.pricePerToken, balance),
    claimable: toBigInt(claimableRaw),
  };
}

/** Vignette + titre + localisation d'un bien (partagé ligne / carte). */
function HoldingIdentity({ property, titleClassName }) {
  const href = `/properties/${property.propertyId}`;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <SafeImage
        src={property.imageUrl}
        alt={property.title}
        className="h-12 w-16 shrink-0 rounded-lg border border-line"
      />
      <div className="min-w-0">
        <Link
          to={href}
          className={cn(
            'block truncate font-semibold text-ink transition-colors duration-150 hover:text-brand-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald dark:hover:text-brand-emerald-300',
            titleClassName,
          )}
        >
          {property.title}
        </Link>
        <span className="mt-0.5 flex items-center gap-1 text-xs text-ink-subtle">
          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{property.location}</span>
        </span>
      </div>
    </div>
  );
}

/**
 * Ligne de portefeuille (tableau desktop) : bien, parts, détention, valeur,
 * revenus à réclamer et actions.
 *
 * @param {{
 *   holding: {property: object, balance: string, ownershipPercent: number},
 *   claimableRaw?: string,
 *   pendingCount?: number,
 *   onClaimed?: (outcome: any) => void,
 *   className?: string
 * }} props
 */
export function HoldingRow({
  holding,
  claimableRaw = '0',
  pendingCount = 0,
  onClaimed,
  onSell,
  className,
}) {
  const values = computeHolding(holding, claimableRaw);
  if (!values) return null;
  const { property, balance, ownershipPercent, valueRaw, claimable } = values;
  const hasClaimable = claimable > 0n;
  const href = `/properties/${property.propertyId}`;

  return (
    <tr
      className={cn(
        'border-t border-line transition-colors duration-150 hover:bg-subtle/50',
        className,
      )}
    >
      <td className="px-4 py-3.5">
        <HoldingIdentity property={property} />
      </td>
      <td className="px-4 py-3.5">
        <span className="font-semibold tabular-nums text-ink">{formatNumber(balance)}</span>
        <span className="ml-1 text-xs text-ink-subtle">parts</span>
        <span className="mt-0.5 block text-xs tabular-nums text-ink-subtle">
          sur {formatNumber(property.totalTokens)}
        </span>
      </td>
      <td className="px-4 py-3.5">
        <span className="font-semibold tabular-nums text-ink">
          {formatPercent(ownershipPercent, 2)}
        </span>
        <ProgressBar
          value={ownershipPercent}
          tone="emerald"
          size="sm"
          label={`Détention : ${formatPercent(ownershipPercent, 2)}`}
          className="mt-1.5 w-28"
        />
      </td>
      <td className="px-4 py-3.5 text-right">
        <span className="font-semibold tabular-nums text-ink">{formatEthAmount(valueRaw)}</span>
      </td>
      <td className="px-4 py-3.5 text-right">
        {hasClaimable ? (
          <>
            <span className="font-semibold tabular-nums text-brand-emerald-700 dark:text-brand-emerald-300">
              {formatCurrency(claimableRaw)}
            </span>
            {pendingCount > 0 ? (
              <span className="mt-0.5 block text-xs text-ink-subtle">
                {formatNumber(pendingCount)} en attente
              </span>
            ) : null}
          </>
        ) : (
          <span className="text-ink-subtle">—</span>
        )}
      </td>
      <td className="px-4 py-3.5">
        <div className="flex items-center justify-end gap-1.5">
          {hasClaimable ? (
            <ClaimIncomeButton
              propertyId={property.propertyId}
              onClaimed={onClaimed}
              size="xs"
            />
          ) : null}
          {onSell ? (
            <Button variant="secondary" size="xs" onClick={() => onSell(holding)}>
              Revendre
            </Button>
          ) : null}
          <Button to={href} variant="ghost" size="xs" rightIcon={ArrowUpRight}>
            Voir
          </Button>
        </div>
      </td>
    </tr>
  );
}

/**
 * Carte de portefeuille (mobile) : bannière, titre, grille 2 colonnes et actions.
 *
 * @param {{
 *   holding: {property: object, balance: string, ownershipPercent: number},
 *   claimableRaw?: string,
 *   pendingCount?: number,
 *   onClaimed?: (outcome: any) => void,
 *   className?: string
 * }} props
 */
export function HoldingCard({
  holding,
  claimableRaw = '0',
  pendingCount = 0,
  onClaimed,
  onSell,
  className,
}) {
  const values = computeHolding(holding, claimableRaw);
  if (!values) return null;
  const { property, balance, ownershipPercent, valueRaw, claimable } = values;
  const hasClaimable = claimable > 0n;
  const href = `/properties/${property.propertyId}`;

  return (
    <Card className={cn('p-4', className)}>
      <Link
        to={href}
        aria-label={`Voir ${property.title}`}
        className="block overflow-hidden rounded-xl border border-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald focus-visible:ring-offset-2 focus-visible:ring-offset-raised"
      >
        <SafeImage
          src={property.imageUrl}
          alt={`Photo du bien ${property.title}`}
          className="aspect-[16/9] w-full"
          imgClassName="transition-transform duration-500 ease-out hover:scale-105"
        />
      </Link>

      <div className="mt-3">
        <Link
          to={href}
          className="font-display text-lg font-semibold leading-snug text-ink transition-colors duration-150 hover:text-brand-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald dark:hover:text-brand-emerald-300"
        >
          {property.title}
        </Link>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-subtle">
          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{property.location}</span>
        </p>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        <div>
          <dt className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
            Parts
          </dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">
            {formatNumber(balance)}
            <span className="ml-1 text-xs font-normal text-ink-subtle">parts</span>
          </dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
            Détention
          </dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">
            {formatPercent(ownershipPercent, 2)}
            <ProgressBar
              value={ownershipPercent}
              tone="emerald"
              size="sm"
              label={`Détention : ${formatPercent(ownershipPercent, 2)}`}
              className="mt-1.5"
            />
          </dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
            Valeur
          </dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">
            {formatEthAmount(valueRaw)}
          </dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
            À réclamer
          </dt>
          <dd
            className={cn(
              'mt-0.5 text-sm font-semibold tabular-nums',
              hasClaimable
                ? 'text-brand-emerald-700 dark:text-brand-emerald-300'
                : 'text-ink-subtle',
            )}
          >
            {hasClaimable ? formatCurrency(claimableRaw) : '—'}
            {hasClaimable && pendingCount > 0 ? (
              <span className="mt-0.5 block text-xs font-normal text-ink-subtle">
                {formatNumber(pendingCount)} en attente
              </span>
            ) : null}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-col gap-2">
        {hasClaimable ? (
          <ClaimIncomeButton
            propertyId={property.propertyId}
            onClaimed={onClaimed}
            size="sm"
            fullWidth
          />
        ) : null}
        {onSell ? (
          <Button variant="secondary" size="sm" fullWidth onClick={() => onSell(holding)}>
            Revendre
          </Button>
        ) : null}
        <Button to={href} variant="secondary" size="sm" fullWidth rightIcon={ArrowUpRight}>
          Voir le bien
        </Button>
      </div>
    </Card>
  );
}

/** Squelette d'une ligne de portefeuille (6 cellules). */
export function HoldingRowSkeleton({ className }) {
  return (
    <tr className={cn('border-t border-line', className)} aria-hidden="true">
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <Skeleton className="h-12 w-16 shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-32 max-w-full" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      </td>
      <td className="px-4 py-3.5">
        <Skeleton className="h-4 w-16" />
      </td>
      <td className="px-4 py-3.5">
        <Skeleton className="h-4 w-14" />
        <Skeleton className="mt-2 h-1.5 w-28 rounded-full" />
      </td>
      <td className="px-4 py-3.5">
        <Skeleton className="ml-auto h-4 w-24" />
      </td>
      <td className="px-4 py-3.5">
        <Skeleton className="ml-auto h-4 w-20" />
      </td>
      <td className="px-4 py-3.5">
        <div className="flex items-center justify-end gap-1.5">
          <Skeleton className="h-8 w-20 rounded-xl" />
          <Skeleton className="h-8 w-14 rounded-xl" />
        </div>
      </td>
    </tr>
  );
}

export default HoldingRow;
