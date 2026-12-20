/**
 * SERVICE RÉEL — walletService (SQUELETTE À IMPLÉMENTER)
 *
 * Utilisé quand VITE_USE_MOCKS=false. Les fonctions lèvent CONTRACT_UNAVAILABLE
 * tant qu'elles ne sont pas branchées (Ethers v6, importé uniquement ici).
 *
 * Adresses : VITE_REAL_ESTATE_TOKEN_ADDRESS, VITE_DISTRIBUTOR_ADDRESS,
 *            VITE_PAYMENT_TOKEN_ADDRESS, VITE_RPC_URL.
 *
 * Correspondance façade → contrats vérifiés :
 *   isWalletAvailable()        → window.ethereum (EIP-1193)
 *   connectWallet()            → eth_requestAccounts + eth_chainId
 *   getConnectedAddress()      → eth_accounts
 *   disconnectWallet()         → cache local (MetaMask ne révoque pas la permission)
 *   getNetwork()               → eth_chainId comparé à VITE_CHAIN_ID → { chainId, name, isExpected }
 *   switchToExpectedNetwork()  → wallet_switchEthereumChain (ajouter la chaîne si erreur 4902)
 *   subscribeToWalletEvents()  → provider.on('accountsChanged' | 'chainChanged')
 *   isAdmin(address)           → RealEstateToken.owner() === address
 *                                OU RentalIncomeDistributor.hasRole(DEPOSITOR_ROLE, address)
 *   getPaymentTokenBalance(a)  → MockERC20.balanceOf(a)                  [extension de façade]
 *   getNativeBalance(a)        → provider.getBalance(a)                  [extension de façade]
 *   getContractStatus()        → RentalIncomeDistributor.paused()         [extension de façade]
 *   mintTestTokens(amount)     → MockERC20.mint(account, amount)         [extension démo]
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
