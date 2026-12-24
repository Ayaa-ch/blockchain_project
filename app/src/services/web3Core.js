/**
 * NOYAU WEB3 (Ethers v6) — partagé par walletService, propertyService et incomeService.
 *
 * Seul endroit qui construit les providers, les signers et les contrats, et qui traduit les erreurs
 * ethers / MetaMask / Solidity en erreurs normalisées (Web3Error) que le frontend sait afficher.
 */

import { BrowserProvider, Contract, Interface, JsonRpcProvider, isAddress } from 'ethers';
import env from '../config/env.js';
import { ERROR_CODES, Web3Error } from './errors.js';
import RealEstateTokenAbi from '../contracts/abi/RealEstateToken.abi.json';
import MarketplaceAbi from '../contracts/abi/Marketplace.abi.json';
import DistributorAbi from '../contracts/abi/RentalIncomeDistributor.abi.json';
import PaymentTokenAbi from '../contracts/abi/MockERC20.abi.json';

/* -------------------------------------------------------------------------- */
/*  Providers et signer                                                       */
/* -------------------------------------------------------------------------- */

let readProvider = null;

/** Provider en lecture seule (RPC configuré) : fonctionne sans wallet connecté. */
export function getReadProvider() {
  if (!readProvider) {
    // cacheTimeout -1 : pas de cache du numéro de bloc, sinon les événements d'une transaction toute fraîche manquent.
    readProvider = new JsonRpcProvider(env.rpcUrl, env.chainId, { staticNetwork: true, cacheTimeout: -1 });
  }
  return readProvider;
}

/** Signer du wallet connecté. Vérifie wallet installé, compte autorisé et bon réseau. */
export async function getSigner() {
  if (typeof window === 'undefined' || !window.ethereum) {
    throw new Web3Error(ERROR_CODES.WALLET_NOT_INSTALLED);
  }
  try {
    // Nouvelle instance à chaque appel : évite les erreurs « network changed » d'ethers.
    const provider = new BrowserProvider(window.ethereum);
    const accounts = await provider.send('eth_accounts', []);
    if (!accounts?.length) throw new Web3Error(ERROR_CODES.WALLET_NOT_CONNECTED);
    const { chainId } = await provider.getNetwork();
    if (Number(chainId) !== env.chainId) throw new Web3Error(ERROR_CODES.WRONG_NETWORK);
    return await provider.getSigner();
  } catch (error) {
    throw toWeb3Error(error);
  }
}

/* -------------------------------------------------------------------------- */
/*  Contrats                                                                  */
/* -------------------------------------------------------------------------- */

function requireContractAddress(address, label) {
  if (!address || !isAddress(address)) {
    throw new Web3Error(
      ERROR_CODES.CONTRACT_UNAVAILABLE,
      `L'adresse du contrat « ${label} » est absente ou invalide. Vérifiez le fichier .env.`,
    );
  }
  return address;
}

export const addresses = {
  realEstateToken: () => requireContractAddress(env.realEstateTokenAddress, 'RealEstateToken'),
  marketplace: () => requireContractAddress(env.marketplaceAddress, 'Marketplace'),
  distributor: () => requireContractAddress(env.distributorAddress, 'RentalIncomeDistributor'),
  paymentToken: () => requireContractAddress(env.paymentTokenAddress, 'MockERC20'),
};

/** @param {import('ethers').ContractRunner} [runner] provider ou signer (provider de lecture par défaut) */
export const contracts = {
  realEstateToken: (runner = getReadProvider()) =>
    new Contract(addresses.realEstateToken(), RealEstateTokenAbi, runner),
  marketplace: (runner = getReadProvider()) =>
    new Contract(addresses.marketplace(), MarketplaceAbi, runner),
  distributor: (runner = getReadProvider()) =>
    new Contract(addresses.distributor(), DistributorAbi, runner),
  paymentToken: (runner = getReadProvider()) =>
    new Contract(addresses.paymentToken(), PaymentTokenAbi, runner),
};

/* -------------------------------------------------------------------------- */
/*  Transactions                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Envoie une transaction, signale le hash dès l'envoi, puis attend la confirmation.
 * @param {() => Promise<import('ethers').ContractTransactionResponse>} send
 * @param {(txHash: string) => void} [onSubmitted]
 * @returns {Promise<import('ethers').ContractTransactionReceipt>}
 */
export async function sendAndWait(send, onSubmitted) {
  try {
    const tx = await send();
    onSubmitted?.(tx.hash);
    const receipt = await tx.wait();
    if (!receipt || receipt.status === 0) throw new Web3Error(ERROR_CODES.TX_REVERTED);
    return receipt;
  } catch (error) {
    throw toWeb3Error(error);
  }
}

/** Retrouve un événement (par nom) émis par `contract` dans un reçu. */
export function findEvent(receipt, contract, eventName) {
  const target = String(contract.target).toLowerCase();
  for (const log of receipt.logs ?? []) {
    if (String(log.address).toLowerCase() !== target) continue;
    try {
      const parsed = contract.interface.parseLog(log);
      if (parsed?.name === eventName) return parsed;
    } catch {
      /* log d'un autre événement */
    }
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/*  Traduction des erreurs                                                    */
/* -------------------------------------------------------------------------- */

const decoders = [RealEstateTokenAbi, MarketplaceAbi, DistributorAbi, PaymentTokenAbi].map(
  (abi) => new Interface(abi),
);

/** Cherche le nom d'une erreur Solidity (custom error) dans une erreur ethers / MetaMask. */
function decodeRevertName(error) {
  const direct = error?.revert?.name || error?.errorName;
  if (direct) return direct;
  const candidates = [
    error?.data,
    error?.error?.data,
    error?.error?.data?.data,
    error?.info?.error?.data,
    error?.info?.error?.data?.data,
    error?.info?.payload?.error?.data,
  ];
  for (const data of candidates) {
    if (typeof data !== 'string' || !data.startsWith('0x') || data.length < 10) continue;
    for (const iface of decoders) {
      try {
        const parsed = iface.parseError(data);
        if (parsed?.name) return parsed.name;
      } catch {
        /* pas cette interface */
      }
    }
  }
  return null;
}

const REVERT_NAME_MAP = {
  IncorrectPayment: [ERROR_CODES.INCORRECT_PAYMENT],
  ListingInactive: [ERROR_CODES.LISTING_INACTIVE],
  ListingNotFound: [ERROR_CODES.INVALID_INPUT, "Cette annonce est introuvable."],
  InsufficientQuantity: [ERROR_CODES.TOKENS_UNAVAILABLE],
  CannotBuyOwnShares: [ERROR_CODES.TOKENS_UNAVAILABLE, 'Vous ne pouvez pas acheter vos propres parts.'],
  InsufficientSellerBalance: [ERROR_CODES.SELLER_BALANCE_TOO_LOW],
  ERC1155InsufficientBalance: [ERROR_CODES.SELLER_BALANCE_TOO_LOW],
  MarketplaceNotApproved: [
    ERROR_CODES.TX_REVERTED,
    "Le marché n'est pas autorisé à transférer ces parts. Autorisez-le puis réessayez.",
  ],
  NotListingSeller: [ERROR_CODES.UNAUTHORIZED],
  PaymentFailed: [ERROR_CODES.TX_REVERTED],
  InvalidQuantity: [ERROR_CODES.INVALID_INPUT, 'La quantité doit être supérieure à zéro.'],
  InvalidPrice: [ERROR_CODES.INVALID_INPUT, 'Le prix doit être supérieur à zéro.'],
  EnforcedPause: [ERROR_CODES.CONTRACT_PAUSED],
  AccessControlUnauthorizedAccount: [ERROR_CODES.UNAUTHORIZED],
  OwnableUnauthorizedAccount: [ERROR_CODES.UNAUTHORIZED],
  AlreadyClaimed: [ERROR_CODES.ALREADY_CLAIMED],
  NothingToClaim: [ERROR_CODES.NOTHING_TO_CLAIM],
  DistributionNotFound: [ERROR_CODES.INVALID_INPUT, 'Cette distribution est introuvable.'],
  NoEligibleTokens: [
    ERROR_CODES.INVALID_INPUT,
    "Aucune part n'existe pour ce bien : le dépôt de revenus est impossible.",
  ],
  ZeroAmount: [ERROR_CODES.INVALID_INPUT, 'Le montant doit être supérieur à zéro.'],
  ERC20InsufficientBalance: [ERROR_CODES.INSUFFICIENT_FUNDS],
  ERC20InsufficientAllowance: [
    ERROR_CODES.TX_REVERTED,
    "Autorisation insuffisante : autorisez d'abord le montant à déposer (étape 1).",
  ],
};

const REVERT_REASON_MAP = {
  'property not found': [ERROR_CODES.INVALID_INPUT, 'Ce bien est introuvable.'],
  'name required': [ERROR_CODES.INVALID_INPUT, 'Le nom du bien est requis.'],
  'location required': [ERROR_CODES.INVALID_INPUT, 'La localisation du bien est requise.'],
  'supply must be positive': [ERROR_CODES.INVALID_INPUT, "Le nombre de parts doit être supérieur à zéro."],
  'invalid holder': [ERROR_CODES.INVALID_INPUT, "L'adresse du détenteur initial est invalide."],
};

/**
 * Transforme n'importe quelle erreur (ethers, MetaMask, Solidity) en Web3Error.
 * @param {unknown} error
 * @returns {Web3Error}
 */
export function toWeb3Error(error) {
  if (error instanceof Web3Error) return error;

  const code = error?.code;
  const text = String(error?.shortMessage || error?.reason || error?.message || '').toLowerCase();

  if (
    code === 4001 ||
    code === 'ACTION_REJECTED' ||
    text.includes('user rejected') ||
    text.includes('user denied')
  ) {
    return new Web3Error(ERROR_CODES.USER_REJECTED, undefined, { cause: error });
  }
  if (code === -32002) {
    return new Web3Error(
      ERROR_CODES.UNKNOWN,
      'Une demande est déjà en attente dans votre wallet. Ouvrez MetaMask pour la traiter.',
      { cause: error },
    );
  }
  if (code === 'INSUFFICIENT_FUNDS' || text.includes('insufficient funds')) {
    return new Web3Error(ERROR_CODES.INSUFFICIENT_FUNDS, undefined, { cause: error });
  }

  const revertName = decodeRevertName(error);
  if (revertName && REVERT_NAME_MAP[revertName]) {
    const [mapped, message] = REVERT_NAME_MAP[revertName];
    return new Web3Error(mapped, message, { cause: error });
  }

  const reason = String(error?.reason || error?.revert?.args?.[0] || '').toLowerCase();
  if (reason && REVERT_REASON_MAP[reason]) {
    const [mapped, message] = REVERT_REASON_MAP[reason];
    return new Web3Error(mapped, message, { cause: error });
  }

  if (
    code === 'NETWORK_ERROR' ||
    code === 'SERVER_ERROR' ||
    code === 'TIMEOUT' ||
    text.includes('failed to fetch') ||
    text.includes('could not detect network') ||
    text.includes('network error')
  ) {
    return new Web3Error(ERROR_CODES.RPC_ERROR, undefined, { cause: error });
  }
  if (code === 'CALL_EXCEPTION' || text.includes('execution reverted')) {
    return new Web3Error(ERROR_CODES.TX_REVERTED, undefined, { cause: error });
  }
  return new Web3Error(ERROR_CODES.UNKNOWN, undefined, { cause: error });
}

/* -------------------------------------------------------------------------- */
/*  Validation d'entrées                                                      */
/* -------------------------------------------------------------------------- */

/** Entier strictement positif → BigInt. */
export function parsePositiveInteger(value, label = 'valeur') {
  const text = String(value ?? '').trim();
  if (!/^\d+$/.test(text) || BigInt(text) <= 0n) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, `La ${label} doit être un entier strictement positif.`);
  }
  return BigInt(text);
}

/** Identifiant (bien, annonce) : entier >= 1 sous forme de chaîne. */
export function parseId(value, label = 'identifiant') {
  const text = String(value ?? '').trim();
  if (!/^\d+$/.test(text)) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, `L'${label} est manquant ou invalide.`);
  }
  return BigInt(text);
}

export function requireAccount(account, label = 'adresse') {
  if (!account || !isAddress(String(account))) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, `L'${label} est invalide.`);
  }
  return String(account);
}
