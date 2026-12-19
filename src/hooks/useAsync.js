import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeWeb3Error } from '../services/index.js';

/**
 * Hook générique de chargement asynchrone.
 * Expose toujours { data, isLoading, error, refetch } (+ isRefetching).
 * Se rafraîchit silencieusement quand le scénario de démonstration change.
 *
 * @template T
 * @param {() => Promise<T>} asyncFn
 * @param {Array<unknown>} [deps]
 * @param {{enabled?: boolean, initialData?: T|null, refetchOnScenarioChange?: boolean}} [options]
 */
export function useAsync(asyncFn, deps = [], options = {}) {
  const { enabled = true, initialData = null, refetchOnScenarioChange = true } = options;

  const [data, setData] = useState(initialData);
  const [isLoading, setIsLoading] = useState(Boolean(enabled));
  const [isRefetching, setIsRefetching] = useState(false);
  const [error, setError] = useState(null);

  const requestIdRef = useRef(0);
  const asyncFnRef = useRef(asyncFn);
  asyncFnRef.current = asyncFn;
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const run = useCallback(async (silent = false) => {
    if (!enabledRef.current) return undefined;
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    if (silent) {
      setIsRefetching(true);
    } else {
      setIsLoading(true);
      setError(null);
    }
    try {
      const result = await asyncFnRef.current();
      if (requestId === requestIdRef.current) {
        setData(result);
        setError(null);
      }
      return result;
    } catch (caught) {
      if (requestId === requestIdRef.current) setError(normalizeWeb3Error(caught));
      return undefined;
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
        setIsRefetching(false);
      }
    }
  }, []);

  // Recharge dès que les dépendances ou l'activation changent.
  useEffect(() => {
    if (!enabled) {
      requestIdRef.current += 1;
      setIsLoading(false);
      setIsRefetching(false);
      setError(null);
      setData(initialData);
      return undefined;
    }
    run(false);
    return () => {
      // Invalide les requêtes en vol au démontage / changement de dépendances
      requestIdRef.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, run, ...deps]);

  // Rafraîchit les données lorsqu'un scénario de démonstration est activé.
  useEffect(() => {
    if (!refetchOnScenarioChange || typeof window === 'undefined') return undefined;
    const handleScenarioChange = () => {
      if (enabledRef.current) run(true);
    };
    window.addEventListener('valorim:mock-scenario-changed', handleScenarioChange);
    return () => window.removeEventListener('valorim:mock-scenario-changed', handleScenarioChange);
  }, [run, refetchOnScenarioChange]);

  const refetch = useCallback(() => run(true), [run]);

  return { data, isLoading, error, isRefetching, refetch, setData };
}

export default useAsync;
