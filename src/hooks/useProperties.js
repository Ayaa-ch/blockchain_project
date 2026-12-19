import { useAsync } from './useAsync.js';
import { propertyService } from '../services/index.js';

/**
 * Liste des biens publiés dans la marketplace.
 * @returns {{data: import('../services/index.js').Property[]|null, isLoading: boolean, error: Error|null, refetch: () => Promise<void>}}
 */
export function useProperties() {
  const { data, isLoading, error, refetch, isRefetching } = useAsync(
    () => propertyService.getListedProperties(),
    [],
    { initialData: null },
  );
  return { data, isLoading, error, refetch, isRefetching };
}

export default useProperties;
