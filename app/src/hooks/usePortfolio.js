import { useAsync } from './useAsync.js';
import { propertyService } from '../services/index.js';

/**
 * Portefeuille d'un compte : [{ property, balance, ownershipPercent }].
 * Sans compte connecté : data = [] et isLoading = false.
 * @param {string|null|undefined} account
 */
export function usePortfolio(account) {
  const enabled = Boolean(account);

  const { data, isLoading, error, refetch, isRefetching } = useAsync(
    async () => {
      if (!account) return [];
      return propertyService.getPortfolio(account);
    },
    [account],
    { enabled, initialData: null },
  );

  return {
    data: enabled ? data : [],
    isLoading: enabled && isLoading,
    error: enabled ? error : null,
    refetch,
    isRefetching,
  };
}

export default usePortfolio;
