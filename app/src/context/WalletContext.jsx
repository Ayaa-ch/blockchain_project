import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import env from '../config/env.js';
import {
  ERROR_CODES,
  getErrorMessage,
  normalizeWeb3Error,
  walletService,
} from '../services/index.js';
import { useToast } from './ToastContext.jsx';

const WalletContext = createContext(null);

const INITIAL_STATE = {
  isAvailable: true,
  address: null,
  network: null,
  isAdmin: false,
  tokenBalanceRaw: null,
  nativeBalanceRaw: null,
  contractPaused: false,
  isInitializing: true,
  isConnecting: false,
  isSwitching: false,
  error: null,
};

/**
 * État global du wallet : adresse, réseau, rôle admin, solde du token de paiement.
 * Toutes les interactions passent par walletService (src/services).
 */
export function WalletProvider({ children }) {
  const toast = useToast();
  const [state, setState] = useState(INITIAL_STATE);
  const syncIdRef = useRef(0);
  const addressRef = useRef(null);

  /** Resynchronise l'état complet depuis le service wallet. */
  const syncWallet = useCallback(async () => {
    const syncId = syncIdRef.current + 1;
    syncIdRef.current = syncId;

    let available = true;
    try {
      available = Boolean(await walletService.isWalletAvailable());
    } catch {
      available = false;
    }

    let address = null;
    try {
      address = walletService.getConnectedAddress() || null;
    } catch {
      address = null;
    }

    const tasks = [walletService.getNetwork().catch(() => null)];
    if (address) {
      tasks.push(walletService.isAdmin(address).catch(() => false));
      tasks.push(walletService.getPaymentTokenBalance(address).catch(() => null));
      tasks.push(Promise.resolve(walletService.getNativeBalance?.(address)).catch(() => null));
    }
    tasks.push(Promise.resolve(walletService.getContractStatus?.()).catch(() => null));
    const [network, adminFlag, balance, nativeBalance, contractStatus] = await Promise.all(tasks);

    if (syncId !== syncIdRef.current) return; // une synchronisation plus récente a pris le relais
    addressRef.current = address;
    setState((prev) => ({
      ...prev,
      isAvailable: available,
      address,
      network: network ?? null,
      isAdmin: Boolean(adminFlag),
      tokenBalanceRaw: address ? balance ?? null : null,
      nativeBalanceRaw: address ? nativeBalance ?? null : null,
      contractPaused: Boolean(contractStatus?.paused),
      isInitializing: false,
    }));
  }, []);

  /** Connexion du wallet (gère wallet non installé et refus utilisateur). */
  const connect = useCallback(async () => {
    setState((prev) => ({ ...prev, isConnecting: true, error: null }));
    try {
      await walletService.connectWallet();
      await syncWallet();
      return { ok: true };
    } catch (caught) {
      const error = normalizeWeb3Error(caught);
      if (error.code === ERROR_CODES.WALLET_NOT_INSTALLED) {
        // Pas de toast : la modale « wallet non installé » prend le relais.
        setState((prev) => ({ ...prev, isAvailable: false, error }));
        return { ok: false, error };
      }
      setState((prev) => ({ ...prev, error }));
      if (error.code === ERROR_CODES.USER_REJECTED) {
        toast.info('Connexion annulée', getErrorMessage(error));
      } else {
        toast.error('Connexion impossible', getErrorMessage(error));
      }
      return { ok: false, error };
    } finally {
      setState((prev) => ({ ...prev, isConnecting: false }));
    }
  }, [syncWallet, toast]);

  /** Déconnexion du wallet. */
  const disconnect = useCallback(async () => {
    try {
      await walletService.disconnectWallet();
    } catch (caught) {
      toast.error('Déconnexion impossible', getErrorMessage(caught));
    }
    await syncWallet();
    toast.info('Wallet déconnecté', 'Vous pouvez vous reconnecter à tout moment.');
  }, [syncWallet, toast]);

  /** Bascule vers le réseau attendu (bouton du bandeau « Mauvais réseau »). */
  const switchNetwork = useCallback(async () => {
    setState((prev) => ({ ...prev, isSwitching: true, error: null }));
    try {
      await walletService.switchToExpectedNetwork();
      await syncWallet();
      toast.success('Réseau modifié', `Vous êtes maintenant connecté au réseau ${env.chainName}.`);
      return { ok: true };
    } catch (caught) {
      const error = normalizeWeb3Error(caught);
      setState((prev) => ({ ...prev, error }));
      if (error.code === ERROR_CODES.USER_REJECTED) {
        toast.info('Changement de réseau annulé', getErrorMessage(error));
      } else {
        toast.error('Changement de réseau impossible', getErrorMessage(error));
      }
      return { ok: false, error };
    } finally {
      setState((prev) => ({ ...prev, isSwitching: false }));
    }
  }, [syncWallet, toast]);

  /** Rafraîchit les soldes (token de paiement + ETH natif). */
  const refreshBalance = useCallback(async () => {
    const address = addressRef.current;
    if (!address) return null;
    try {
      const [balance, nativeBalance] = await Promise.all([
        walletService.getPaymentTokenBalance(address),
        Promise.resolve(walletService.getNativeBalance?.(address)).catch(() => null),
      ]);
      setState((prev) =>
        prev.address === address
          ? { ...prev, tokenBalanceRaw: balance, nativeBalanceRaw: nativeBalance ?? prev.nativeBalanceRaw }
          : prev,
      );
      return balance;
    } catch {
      return null;
    }
  }, []);

  const clearError = useCallback(() => setState((prev) => ({ ...prev, error: null })), []);

  // Synchronisation initiale + abonnement aux événements wallet / scénarios de démo.
  useEffect(() => {
    syncWallet();

    let unsubscribe = () => {};
    try {
      unsubscribe =
        walletService.subscribeToWalletEvents({
          onAccountsChanged: () => {
            syncWallet();
          },
          onChainChanged: () => {
            syncWallet();
          },
        }) || (() => {});
    } catch {
      /* service réel non branché : pas d'abonnement */
    }

    const handleScenarioChange = () => {
      syncWallet();
    };
    window.addEventListener('valorim:mock-scenario-changed', handleScenarioChange);

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
      window.removeEventListener('valorim:mock-scenario-changed', handleScenarioChange);
    };
  }, [syncWallet]);

  const data = useMemo(
    () => ({
      address: state.address,
      network: state.network,
      isAdmin: state.isAdmin,
      tokenBalanceRaw: state.tokenBalanceRaw,
      nativeBalanceRaw: state.nativeBalanceRaw,
      contractPaused: state.contractPaused,
      isAvailable: state.isAvailable,
      isCorrectNetwork: Boolean(state.network?.isExpected),
      expectedNetwork: { chainId: env.chainId, name: env.chainName },
    }),
    [
      state.address,
      state.network,
      state.isAdmin,
      state.tokenBalanceRaw,
      state.nativeBalanceRaw,
      state.contractPaused,
      state.isAvailable,
    ],
  );

  const value = useMemo(
    () => ({
      data,
      isLoading: state.isInitializing,
      error: state.error,
      refetch: syncWallet,
      isConnecting: state.isConnecting,
      isSwitching: state.isSwitching,
      connect,
      disconnect,
      switchNetwork,
      refreshBalance,
      clearError,
    }),
    [
      data,
      state.isInitializing,
      state.error,
      state.isConnecting,
      state.isSwitching,
      syncWallet,
      connect,
      disconnect,
      switchNetwork,
      refreshBalance,
      clearError,
    ],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWalletContext() {
  const context = useContext(WalletContext);
  if (!context) throw new Error('useWallet doit être utilisé à l’intérieur de <WalletProvider>.');
  return context;
}

export default WalletContext;
