import { useAsync } from './useAsync.js';
import { incomeService } from '../services/index.js';

/**
 * Charge l'historique complet des distributions de chaque bien détenu et
 * l'aplatit en une liste enrichie (propertyId, propertyTitle, propertyImage…).
 * S'appuie uniquement sur la façade existante `incomeService.getDistributionHistory`.
 *
 * @param {string|null|undefined} account
 * @param {Array<{property: object, balance: string, ownershipPercent: number}>} holdings
 * @returns {{data: Array<object>, isLoading: boolean, error: Error|null, refetch: () => Promise<void>}}
 */
export function useRevenueAnalytics(account, holdings) {
  const safeHoldings = Array.isArray(holdings) ? holdings : [];
  const idsKey = safeHoldings
    .map((holding) => String(holding.property.propertyId))
    .sort()
    .join(',');
  const enabled = Boolean(account) && idsKey.length > 0;

  const { data, isLoading, error, refetch, isRefetching } = useAsync(
    async () => {
      if (!account) return [];
      const entries = await Promise.all(
        safeHoldings.map(async (holding) => {
          const propertyId = String(holding.property.propertyId);
          const history = await incomeService.getDistributionHistory(propertyId, account);
          return (history || []).map((distribution) => ({
            ...distribution,
            propertyId,
            propertyTitle: holding.property.title,
            propertyImage: holding.property.imageUrl,
          }));
        }),
      );
      return entries
        .flat()
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    },
    [account, idsKey],
    { enabled, initialData: null },
  );

  return {
    data: enabled ? data || [] : [],
    isLoading: enabled && isLoading,
    error: enabled ? error : null,
    refetch,
    isRefetching,
  };
}

export default useRevenueAnalytics;
