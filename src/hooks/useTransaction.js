import { useCallback, useMemo, useRef, useState } from 'react';
import { ERROR_CODES, Web3Error, normalizeWeb3Error } from '../services/index.js';

/** États d'une transaction. */
export const TX_STATUS = Object.freeze({
  IDLE: 'idle',
  AWAITING_SIGNATURE: 'awaiting-signature',
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  FAILED: 'failed',
});

const INITIAL_STATE = Object.freeze({
  status: TX_STATUS.IDLE,
  txHash: null,
  txHashes: [],
  error: null,
  progress: null,
  result: null,
});

/**
 * Gère le cycle de vie d'une transaction :
 * idle → awaiting-signature → pending → confirmed | failed.
 *
 * Usage :
 *   const tx = useTransaction();
 *   const outcome = await tx.execute(({ onSubmitted, onProgress }) =>
 *     propertyService.buyTokens(id, qty, { onSubmitted }),
 *   );
 *   if (outcome.ok) { ... }
 *
 * Le callback `task` reçoit :
 *   - onSubmitted(txHash) : passe l'état à "pending" et mémorise le hash
 *   - onProgress({done, total}) : met à jour la progression (réclamations multiples)
 */
export function useTransaction() {
  const [state, setState] = useState(INITIAL_STATE);
  const activeRef = useRef(false);

  const reset = useCallback(() => {
    if (activeRef.current) return;
    setState(INITIAL_STATE);
  }, []);

  const execute = useCallback(async (task) => {
    if (activeRef.current) {
      return {
        ok: false,
        error: new Web3Error(ERROR_CODES.UNKNOWN, 'Une transaction est déjà en cours. Patientez un instant.'),
      };
    }
    activeRef.current = true;
    const collectedHashes = [];
    setState({ ...INITIAL_STATE, status: TX_STATUS.AWAITING_SIGNATURE });

    const onSubmitted = (hash) => {
      if (!hash) return;
      collectedHashes.push(hash);
      setState((prev) => ({
        ...prev,
        status: TX_STATUS.PENDING,
        txHash: hash,
        txHashes: [...collectedHashes],
      }));
    };

    const onProgress = (progress) => {
      if (!progress) return;
      setState((prev) => ({ ...prev, progress }));
    };

    try {
      const result = await task({ onSubmitted, onProgress });
      const finalHash =
        result?.txHash ||
        result?.txHashes?.[result.txHashes.length - 1] ||
        collectedHashes[collectedHashes.length - 1] ||
        null;
      setState((prev) => ({
        ...prev,
        status: TX_STATUS.CONFIRMED,
        txHash: finalHash || prev.txHash,
        txHashes: collectedHashes.length ? [...collectedHashes] : prev.txHashes,
        error: null,
        result: result ?? null,
      }));
      return { ok: true, result };
    } catch (caught) {
      const error = normalizeWeb3Error(caught);
      setState((prev) => ({
        ...prev,
        status: TX_STATUS.FAILED,
        error,
        partial: error.partial ?? null,
      }));
      return { ok: false, error, partial: error.partial ?? null };
    } finally {
      activeRef.current = false;
    }
  }, []);

  const derived = useMemo(
    () => ({
      isActive: state.status === TX_STATUS.AWAITING_SIGNATURE || state.status === TX_STATUS.PENDING,
      isBusy: state.status === TX_STATUS.AWAITING_SIGNATURE || state.status === TX_STATUS.PENDING,
      isConfirmed: state.status === TX_STATUS.CONFIRMED,
      isFailed: state.status === TX_STATUS.FAILED,
      isRejected: state.status === TX_STATUS.FAILED && state.error?.code === ERROR_CODES.USER_REJECTED,
      isIdle: state.status === TX_STATUS.IDLE,
    }),
    [state.status, state.error],
  );

  return { ...state, ...derived, execute, reset };
}

export default useTransaction;
