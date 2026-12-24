/**
 * SERVICE RÉEL — walletService (Ethers v6 + MetaMask / EIP-1193)
 *
 * Utilisé quand VITE_USE_MOCKS=false. Même façade que __mocks__/walletService.js.
 *
 *   isWalletAvailable()        → window.ethereum (et amorçage du compte autorisé)
 *   connectWallet()            → eth_requestAccounts + eth_chainId
 *   getConnectedAddress()      → compte en cache (synchrone, alimenté par eth_accounts)
 *   disconnectWallet()         → drapeau local (MetaMask ne révoque pas la permission)
 *   getNetwork()               → eth_chainId comparé à VITE_CHAIN_ID
 *   switchToExpectedNetwork()  → wallet_switchEthereumChain (+ wallet_addEthereumChain si 4902)
 *   subscribeToWalletEvents()  → accountsChanged / chainChanged
 *   isAdmin(address)           → RealEstateToken.owner() OU RentalIncomeDistributor.hasRole(DEPOSITOR_ROLE)
 *   getPaymentTokenBalance(a)  → MockERC20.balanceOf(a)
 *   getNativeBalance(a)        → provider.getBalance(a)
 *   getContractStatus()        → RentalIncomeDistributor.paused()
 *   mintTestTokens(amount)     → MockERC20.mint(account, amount)
 */

import { getAddress, toBeHex } from 'ethers';
import env from '../config/env.js';
import { ERROR_CODES, Web3Error } from './errors.js';
import {
  contracts,
  getReadProvider,
  getSigner,
  parsePositiveInteger,
  requireAccount,
  sendAndWait,
  toWeb3Error,
} from './web3Core.js';

const DISCONNECT_KEY = 'valorim:wallet-disconnected';
const KNOWN_NETWORKS = { 1: 'Ethereum', 11155111: 'Sepolia', 31337: 'Hardhat Local' };

/** Compte actuellement autorisé (cache : getConnectedAddress est synchrone dans la façade). */
let cachedAddress = null;

const ethereum = () => (typeof window !== 'undefined' ? window.ethereum : undefined);

function wasDisconnectedByUser() {
  try {
    return window.localStorage.getItem(DISCONNECT_KEY) === '1';
  } catch {
    return false;
  }
}

function setDisconnectedByUser(value) {
  try {
    if (value) window.localStorage.setItem(DISCONNECT_KEY, '1');
    else window.localStorage.removeItem(DISCONNECT_KEY);
  } catch {
    /* stockage indisponible : sans conséquence */
  }
}

function pickAccount(accounts) {
  if (!Array.isArray(accounts) || accounts.length === 0 || wasDisconnectedByUser()) return null;
  try {
    return getAddress(accounts[0]);
  } catch {
    return null;
  }
}

async function refreshCachedAddress() {
  const provider = ethereum();
  if (!provider) {
    cachedAddress = null;
    return;
  }
  try {
    cachedAddress = pickAccount(await provider.request({ method: 'eth_accounts' }));
  } catch {
    cachedAddress = null;
  }
}

function describeNetwork(chainId) {
  const isExpected = chainId === env.chainId;
  return {
    chainId,
    name: isExpected ? env.chainName : KNOWN_NETWORKS[chainId] ?? `Réseau ${chainId}`,
    isExpected,
  };
}

export const walletService = {
  /**
   * Async volontairement : amorce le compte en cache avant que le contexte ne lise
   * getConnectedAddress() (le contexte fait `await isWalletAvailable()`).
   */
  async isWalletAvailable() {
    await refreshCachedAddress();
    return Boolean(ethereum());
  },

  async connectWallet() {
    const provider = ethereum();
    if (!provider) throw new Web3Error(ERROR_CODES.WALLET_NOT_INSTALLED);
    try {
      const accounts = await provider.request({ method: 'eth_requestAccounts' });
      setDisconnectedByUser(false);
      cachedAddress = pickAccount(accounts);
      const network = await walletService.getNetwork();
      return {
        address: cachedAddress,
        chainId: network.chainId,
        isCorrectNetwork: network.isExpected,
      };
    } catch (error) {
      throw toWeb3Error(error);
    }
  },

  disconnectWallet() {
    setDisconnectedByUser(true);
    cachedAddress = null;
  },

  getConnectedAddress() {
    return cachedAddress;
  },

  async getNetwork() {
    const provider = ethereum();
    // Sans wallet, on ne signale pas de mauvais réseau : la modale d'installation prend le relais.
    if (!provider) return { chainId: env.chainId, name: env.chainName, isExpected: true };
    try {
      const hex = await provider.request({ method: 'eth_chainId' });
      return describeNetwork(Number(BigInt(hex)));
    } catch (error) {
      throw toWeb3Error(error);
    }
  },

  async switchToExpectedNetwork() {
    const provider = ethereum();
    if (!provider) throw new Web3Error(ERROR_CODES.WALLET_NOT_INSTALLED);
    const chainIdHex = toBeHex(env.chainId);
    try {
      try {
        await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: chainIdHex }] });
      } catch (error) {
        // 4902 : chaîne inconnue du wallet → on la lui ajoute (cas du nœud Hardhat local).
        if (error?.code !== 4902 && error?.data?.originalError?.code !== 4902) throw error;
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: chainIdHex,
              chainName: env.chainName,
              rpcUrls: [env.rpcUrl],
              nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
              blockExplorerUrls: env.explorerUrl ? [env.explorerUrl] : undefined,
            },
          ],
        });
      }
      return await walletService.getNetwork();
    } catch (error) {
      throw toWeb3Error(error);
    }
  },

  subscribeToWalletEvents({ onAccountsChanged, onChainChanged } = {}) {
    const provider = ethereum();
    if (!provider?.on) return () => {};
    const handleAccounts = (accounts) => {
      cachedAddress = pickAccount(accounts);
      onAccountsChanged?.(accounts);
    };
    const handleChain = (chainIdHex) => {
      onChainChanged?.(Number(BigInt(chainIdHex)));
    };
    provider.on('accountsChanged', handleAccounts);
    provider.on('chainChanged', handleChain);
    return () => {
      provider.removeListener?.('accountsChanged', handleAccounts);
      provider.removeListener?.('chainChanged', handleChain);
    };
  },

  async isAdmin(address) {
    const account = requireAccount(address);
    try {
      const token = contracts.realEstateToken();
      const distributor = contracts.distributor();
      const [owner, depositorRole] = await Promise.all([token.owner(), distributor.DEPOSITOR_ROLE()]);
      if (String(owner).toLowerCase() === account.toLowerCase()) return true;
      return Boolean(await distributor.hasRole(depositorRole, account));
    } catch {
      return false; // contrats injoignables : pas de droits d'administration
    }
  },

  async getPaymentTokenBalance(account) {
    try {
      return (await contracts.paymentToken().balanceOf(requireAccount(account))).toString();
    } catch (error) {
      throw toWeb3Error(error);
    }
  },

  async getNativeBalance(account) {
    try {
      return (await getReadProvider().getBalance(requireAccount(account))).toString();
    } catch (error) {
      throw toWeb3Error(error);
    }
  },

  async getContractStatus() {
    try {
      return { paused: Boolean(await contracts.distributor().paused()) };
    } catch {
      return { paused: false };
    }
  },

  async mintTestTokens(amount, options = {}) {
    const raw = parsePositiveInteger(amount, 'quantité à créer');
    const signer = await getSigner();
    const receipt = await sendAndWait(
      async () => contracts.paymentToken(signer).mint(await signer.getAddress(), raw),
      options.onSubmitted,
    );
    return { txHash: receipt.hash, amount: raw.toString() };
  },
};

export default walletService;
