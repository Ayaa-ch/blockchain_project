import { useWalletContext } from '../context/WalletContext.jsx';

/**
 * Hook wallet : expose { data, isLoading, error, refetch } et les actions.
 *
 * data = {
 *   address, network, isAdmin, tokenBalanceRaw, isAvailable,
 *   isCorrectNetwork, expectedNetwork
 * }
 *
 * Actions : connect(), disconnect(), switchNetwork(), refreshBalance(), clearError().
 */
export function useWallet() {
  return useWalletContext();
}

export default useWallet;
