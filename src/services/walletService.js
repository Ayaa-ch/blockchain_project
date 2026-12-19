/**
 * SERVICE RÉEL — walletService (SQUELETTE À IMPLÉMENTER par le membre 4)
 *
 * Ce fichier est utilisé quand VITE_USE_MOCKS=false.
 * Toutes les fonctions de la façade existent pour que l'application compile,
 * mais elles lèvent CONTRACT_UNAVAILABLE tant qu'elles ne sont pas branchées.
 *
 * Pistes d'implémentation (EIP-1193 / MetaMask) :
 *   isWalletAvailable()        → typeof window !== 'undefined' && Boolean(window.ethereum)
 *   connectWallet()            → window.ethereum.request({ method: 'eth_requestAccounts' }) + eth_chainId
 *   getConnectedAddress()      → compte autorisé courant (mis en cache via accountsChanged)
 *   disconnectWallet()         → effacer le cache local (MetaMask ne coupe pas la permission)
 *   getNetwork()               → eth_chainId comparé à VITE_CHAIN_ID → { chainId, name, isExpected }
 *   switchToExpectedNetwork()  → wallet_switchEthereumChain (ajouter la chaîne si 4902)
 *   subscribeToWalletEvents()  → window.ethereum.on('accountsChanged' | 'chainChanged'), retirer avec removeListener
 *   isAdmin(address)           → lecture du contrat de rôles (CONTRACT_NAMES.access.isAdmin)
 *   getPaymentTokenBalance()   → lecture ERC-20 (CONTRACT_NAMES.token.balanceOf) — extension de façade
 */

import { CONTRACT_NAMES } from './contractNames.js';
import { ERROR_CODES, Web3Error } from './errors.js';

const notImplemented = (functionName) => {
  throw new Web3Error(
    ERROR_CODES.CONTRACT_UNAVAILABLE,
    `Le service réel « ${functionName} » n'est pas encore branché. Activez VITE_USE_MOCKS=true ou implémentez-le.`,
  );
};

export const walletService = {
  isWalletAvailable() {
    return typeof window !== 'undefined' && Boolean(window.ethereum);
  },

  async connectWallet() {
    return notImplemented('walletService.connectWallet (eth_requestAccounts)');
  },

  disconnectWallet() {
    return notImplemented('walletService.disconnectWallet');
  },

  getConnectedAddress() {
    return null;
  },

  async getNetwork() {
    return notImplemented('walletService.getNetwork (eth_chainId)');
  },

  async switchToExpectedNetwork() {
    return notImplemented('walletService.switchToExpectedNetwork (wallet_switchEthereumChain)');
  },

  subscribeToWalletEvents() {
    // À remplacer par provider.on('accountsChanged' | 'chainChanged').
    return () => {};
  },

  async isAdmin() {
    return notImplemented(`walletService.isAdmin (${CONTRACT_NAMES.access.isAdmin})`);
  },

  async getPaymentTokenBalance() {
    return notImplemented(`walletService.getPaymentTokenBalance (${CONTRACT_NAMES.token.balanceOf})`);
  },

  async getNativeBalance() {
    return notImplemented('walletService.getNativeBalance (provider.getBalance)');
  },

  async getContractStatus() {
    return notImplemented(`walletService.getContractStatus (${CONTRACT_NAMES.property.paused})`);
  },

  async mintTestTokens() {
    return notImplemented(`walletService.mintTestTokens (${CONTRACT_NAMES.token.mint})`);
  },
};

export default walletService;
