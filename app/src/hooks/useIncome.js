import { useAsync } from './useAsync.js';
import env from '../config/env.js';
import { formatTokenAmount, incomeService, rawToNumber } from '../services/index.js';
import { useMemo } from 'react';

const TOKEN_DECIMALS = env.paymentTokenDecimals;

/** Construit les 6 derniers mois (du plus ancien au plus récent) pour le graphique. */
function createMonthlyBuckets(now = new Date()) {
  const buckets = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const label = new Intl.DateTimeFormat('fr-FR', { month: 'short' })
      .format(date)
      .replace('.', '');
    buckets.push({ key, label: label.charAt(0).toUpperCase() + label.slice(1), amount: 0 });
  }
  return buckets;
}

/** Résumé vide (aucun bien détenu). */
export function createEmptySummary() {
  return {
    claimableByProperty: [],
    totalClaimableRaw: '0',
    totalClaimableFormatted: formatTokenAmount('0', TOKEN_DECIMALS),
    totalClaimedRaw: '0',
    totalClaimedFormatted: formatTokenAmount('0', TOKEN_DECIMALS),
    pendingCount: 0,
    monthly: createMonthlyBuckets(),
    activity: [],
    currentMonthClaimed: 0,
    previousMonthClaimed: 0,
  };
}

/** Agrège les revenus de plusieurs biens (tableau de bord, portefeuille). */
function buildSummary(entries, holdings) {
  const titleById = new Map(
    (holdings || []).map((holding) => [String(holding.property.propertyId), holding.property]),
  );
  const months = createMonthlyBuckets();
  const monthIndex = new Map(months.map((month, index) => [month.key, index]));

  let totalClaimable = 0n;
  let totalClaimed = 0n;
  let pendingCount = 0;
  const claimableByProperty = [];
  const activity = [];

  entries.forEach(({ propertyId, claimable, history }) => {
    const id = String(propertyId);
    const property = titleById.get(id);
    const title = property?.title || `Bien #${id}`;
    const pendingRaw = BigInt(claimable?.claimableRaw || '0');
    const pendingDistributions = (history || []).filter(
      (distribution) => BigInt(distribution.myPending || '0') > 0n,
    ).length;

    totalClaimable += pendingRaw;
    pendingCount += pendingDistributions;

    if (pendingRaw > 0n) {
      claimableByProperty.push({
        propertyId: id,
        property: property || null,
        title,
        claimableRaw: pendingRaw.toString(),
        claimableFormatted: formatTokenAmount(pendingRaw.toString(), TOKEN_DECIMALS),
        pendingCount: pendingDistributions,
      });
    }

    (history || []).forEach((distribution) => {
      const myClaimed = BigInt(distribution.myClaimed || '0');
      if (distribution.hasClaimed && myClaimed > 0n) {
        totalClaimed += myClaimed;
        const timestamp = distribution.claimedAt || distribution.timestamp;
        const date = new Date(timestamp);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        if (monthIndex.has(monthKey)) {
          months[monthIndex.get(monthKey)].amount += rawToNumber(
            myClaimed.toString(),
            TOKEN_DECIMALS,
          );
        }
        activity.push({
          id: `claim-${id}-${distribution.distributionId}`,
          type: 'claim',
          propertyId: id,
          title,
          label: 'Loyers perçus',
          amountRaw: myClaimed.toString(),
          timestamp,
          txHash: distribution.claimTxHash || null,
          direction: 'in',
        });
      }

      const myPending = BigInt(distribution.myPending || '0');
      if (myPending > 0n) {
        activity.push({
          id: `pending-${id}-${distribution.distributionId}`,
          type: 'pending',
          propertyId: id,
          title,
          label: 'Loyers distribués — à réclamer',
          amountRaw: myPending.toString(),
          timestamp: distribution.timestamp,
          txHash: distribution.txHash || null,
          direction: 'pending',
        });
      }
    });
  });

  activity.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  months.forEach((month) => {
    month.amount = Math.round(month.amount * 100) / 100;
  });

  return {
    claimableByProperty: claimableByProperty.sort(
      (a, b) => Number(a.propertyId) - Number(b.propertyId),
    ),
    totalClaimableRaw: totalClaimable.toString(),
    totalClaimableFormatted: formatTokenAmount(totalClaimable.toString(), TOKEN_DECIMALS),
    totalClaimedRaw: totalClaimed.toString(),
    totalClaimedFormatted: formatTokenAmount(totalClaimed.toString(), TOKEN_DECIMALS),
    pendingCount,
    monthly: months,
    activity: activity.slice(0, 8),
    currentMonthClaimed: months[months.length - 1]?.amount ?? 0,
    previousMonthClaimed: months[months.length - 2]?.amount ?? 0,
  };
}

/**
 * Revenus d'un bien : montant réclamable + historique des distributions.
 * @param {string|undefined} propertyId
 * @param {string|null|undefined} account
 * @returns {{data: {claimable: {claimableRaw: string, claimableFormatted: string}, history: import('../services/index.js').Distribution[]}|null, isLoading: boolean, error: Error|null, refetch: () => Promise<void>}}
 */
export function useIncome(propertyId, account) {
  const enabled = propertyId !== undefined && propertyId !== null && String(propertyId).trim() !== '';

  const { data, isLoading, error, refetch, isRefetching } = useAsync(
    async () => {
      const [claimable, history] = await Promise.all([
        account
          ? incomeService.getClaimableIncome(propertyId, account)
          : Promise.resolve({ claimableRaw: '0', claimableFormatted: '0' }),
        incomeService.getDistributionHistory(propertyId, account || undefined),
      ]);
      return { claimable, history };
    },
    [propertyId, account],
    { enabled, initialData: null },
  );

  return { data: enabled ? data : null, isLoading: enabled && isLoading, error, refetch, isRefetching };
}

/**
 * Agrégat des revenus pour plusieurs biens détenus (tableau de bord / portefeuille).
 * @param {string|null|undefined} account
 * @param {Array<{property: object, balance: string, ownershipPercent: number}>} holdings
 */
export function useIncomeSummary(account, holdings) {
  const safeHoldings = Array.isArray(holdings) ? holdings : [];
  const idsKey = safeHoldings
    .map((holding) => String(holding.property.propertyId))
    .sort()
    .join(',');
  const enabled = Boolean(account) && idsKey.length > 0;

  const { data, isLoading, error, refetch, isRefetching } = useAsync(
    async () => {
      if (!account) return createEmptySummary();
      const ids = idsKey ? idsKey.split(',') : [];
      const entries = await Promise.all(
        ids.map(async (propertyId) => {
          const [claimable, history] = await Promise.all([
            incomeService.getClaimableIncome(propertyId, account),
            incomeService.getDistributionHistory(propertyId, account),
          ]);
          return { propertyId, claimable, history };
        }),
      );
      return buildSummary(entries, safeHoldings);
    },
    [account, idsKey],
    { enabled, initialData: null },
  );

  const emptySummary = useMemo(() => createEmptySummary(), []);

  return {
    data: data || emptySummary,
    isLoading: enabled && isLoading,
    error: enabled ? error : null,
    refetch,
    isRefetching,
  };
}

export default useIncome;
