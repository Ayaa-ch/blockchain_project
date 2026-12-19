/**
 * MOCK — walletService
 *
 * Simule un wallet injecté (type MetaMask / EIP-1193) sans aucune extension.
 * Correspondances indicatives pour le service réel :
 *   - connectWallet            → eth_requestAccounts + eth_chainId
 *   - getConnectedAddress      → eth_accounts (compte déjà autorisé)
 *   - getNetwork / switch      → eth_chainId + wallet_switchEthereumChain
 *   - subscribeToWalletEvents  → provider.on('accountsChanged' | 'chainChanged')
 *   - isAdmin                  → CONTRACT_NAMES.access.isAdmin (lecture du contrat de rôles)
 *   - getPaymentTokenBalance   → CONTRACT_NAMES.token.balanceOf (ERC-20, extension de façade)
 */

import { ERROR_CODES, Web3Error } from '../errors.js';
import {
  getMockDb,
  getMockNetwork,
  getMockScenario,
  subscribeMockWalletEvents,
  emitWalletEvent,
  simulateDelay,
  requireAddress,
  forceExpectedNetwork,
} from './mockRuntime.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const walletService = {
  /**
   * Un wallet est-il disponible ? (faux dans le scénario "walletNotInstalled")
   * @returns {boolean}
   */
  isWalletAvailable() {
    return getMockScenario() !== 'walletNotInstalled';
  },

  /**
   * Simule la connexion du wallet.
   * @returns {Promise<{address: string, chainId: number, isCorrectNetwork: boolean}>}
   */
  async connectWallet() {
    if (getMockScenario() === 'walletNotInstalled') {
      throw new Web3Error(ERROR_CODES.WALLET_NOT_INSTALLED);
    }
    await simulateDelay('wallet');
    if (getMockScenario() === 'userRejects') {
      throw new Web3Error(
        ERROR_CODES.USER_REJECTED,
        'Vous avez refusé la connexion de votre wallet.',
      );
    }
    const db = getMockDb();
    db.wallet.connected = true;
    const network = getMockNetwork();
    emitWalletEvent('accountsChanged', [db.wallet.address]);
    return {
      address: db.wallet.address,
      chainId: network.chainId,
      isCorrectNetwork: network.isExpected,
    };
  },

  /** Déconnecte le wallet simulé (les données restent en mémoire pour la démo). */
  disconnectWallet() {
    const db = getMockDb();
    db.wallet.connected = false;
    emitWalletEvent('accountsChanged', []);
  },

  /**
   * @returns {string|null} adresse connectée ou null.
   */
  getConnectedAddress() {
    const db = getMockDb();
    return db.wallet.connected ? db.wallet.address : null;
  },

  /**
   * @returns {Promise<{chainId: number, name: string, isExpected: boolean}>}
   */
  async getNetwork() {
    await simulateDelay('wallet');
    return getMockNetwork();
  },

  /**
   * Bascule le wallet simulé sur le réseau attendu.
   * Scénarios : walletNotInstalled → WALLET_NOT_INSTALLED ; userRejects → USER_REJECTED.
   * @returns {Promise<{chainId: number, name: string, isExpected: boolean}>}
   */
  async switchToExpectedNetwork() {
    if (getMockScenario() === 'walletNotInstalled') {
      throw new Web3Error(ERROR_CODES.WALLET_NOT_INSTALLED);
    }
    const db = getMockDb();
    if (!db.wallet.connected) {
      throw new Web3Error(ERROR_CODES.WALLET_NOT_CONNECTED);
    }
    await simulateDelay('wallet');
    if (getMockScenario() === 'userRejects') {
      throw new Web3Error(
        ERROR_CODES.USER_REJECTED,
        'Vous avez refusé le changement de réseau dans votre wallet.',
      );
    }
    forceExpectedNetwork();
    const network = getMockNetwork();
    emitWalletEvent('chainChanged', network.chainId);
    return network;
  },

  /**
   * S'abonne aux événements du wallet simulé.
   * @param {{onAccountsChanged?: (accounts: string[]) => void, onChainChanged?: (chainId: number) => void}} handlers
   * @returns {() => void} fonction de désabonnement
   */
  subscribeToWalletEvents({ onAccountsChanged, onChainChanged } = {}) {
    return subscribeMockWalletEvents({ onAccountsChanged, onChainChanged });
  },

  /**
   * Vérifie si l'adresse possède le rôle administrateur.
   * @param {string} address
   * @returns {Promise<boolean>}
   */
  async isAdmin(address) {
    const key = requireAddress(address, 'adresse');
    await wait(180);
    const db = getMockDb();
    return db.admins.includes(key);
  },

  /**
   * Solde du token de paiement (extension de façade — utilisée par WalletBadge, BuyPanel et l'admin).
   * Contrat : CONTRACT_NAMES.token.balanceOf.
   * @param {string} account
   * @returns {Promise<string>} montant brut (unité minimale)
   */
  async getPaymentTokenBalance(account) {
    const key = requireAddress(account, 'adresse');
    await simulateDelay('wallet');
    const db = getMockDb();
    return db.tokenBalances[key] ?? '0';
  },
};

export default walletService;
export { setMockScenario, getMockScenario, MOCK_SCENARIOS } from './mockRuntime.js';
