import { useAsync } from './useAsync.js';
import { propertyService } from '../services/index.js';

/**
 * Détail d'un bien + stock de parts disponible (make sûr à jour après un achat).
 * @param {string|undefined} propertyId
 * @returns {{data: import('../services/index.js').Property|null, isLoading: boolean, error: Error|null, refetch: () => Promise<void>}}
 */
export function useProperty(propertyId) {
  const enabled = propertyId !== undefined && propertyId !== null && String(propertyId).trim() !== '';

  const { data, isLoading, error, refetch, isRefetching } = useAsync(
    async () => {
      const [property, availableTokens] = await Promise.all([
        propertyService.getProperty(propertyId),
        propertyService.getAvailableTokens(propertyId),
      ]);
      const gallery = Array.from(
        new Set(
          [property.imageUrl, ...(Array.isArray(property.gallery) ? property.gallery : [])].filter(
            Boolean,
          ),
        ),
      );
      return {
        ...property,
        availableTokens: String(availableTokens),
        gallery,
      };
    },
    [propertyId],
    { enabled, initialData: null },
  );

  return { data: enabled ? data : null, isLoading: enabled && isLoading, error, refetch, isRefetching };
}

export default useProperty;
