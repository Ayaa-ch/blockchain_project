/**
 * Runtime commun aux mocks :
 * - scénarios de démonstration (`setMockScenario`)
 * - état en mémoire (base de démonstration mutable)
 * - délais simulés, aléas de transaction et événements wallet simulés
 *
 * Les scénarios disponibles : "default", "walletNotInstalled", "wrongNetwork",
 * "userRejects", "txFails", "emptyMarketplace", "slowNetwork".
 */

import { ERROR_CODES, Web3Error } from '../errors.js';
import { formatTokenAmount } from '../../lib/format.js';
import {
  EXPECTED_NETWORK,
  createInitialMockDb,
  resetMockDbInPlace,
} from '../mockData.js';

/** Liste des scénarios de démonstration (libellés français pour l'interface). */
export const MOCK_SCENARIOS = Object.freeze({
  default: Object.freeze({
    label: 'Fonctionnement normal',
    description: 'Toutes les opérations aboutissent.',
  }),
  walletNotInstalled: Object.freeze({
    label: 'Wallet non installé',
    description: 'Aucun wallet détecté : connexion impossible, lien MetaMask affiché.',
  }),
  wrongNetwork: Object.freeze({
    label: 'Mauvais réseau',
    description: 'Le wallet est connecté sur Ethereum Mainnet au lieu du réseau attendu.',
  }),
  userRejects: Object.freeze({
    label: 'Signature refusée',
    description: "L'utilisateur annule chaque demande de signature ou de connexion.",
  }),
  txFails: Object.freeze({
    label: 'Transaction en échec',
    description: 'La transaction est envoyée puis rejetée par la blockchain.',
  }),
  emptyMarketplace: Object.freeze({
    label: 'Marketplace vide',
    description: 'Aucun bien publié dans la marketplace.',
  }),
  slowNetwork: Object.freeze({
    label: 'Réseau lent',
    description: 'Les appels et transactions prennent plusieurs secondes.',
  }),
  contractPaused: Object.freeze({
    label: 'Contrat en pause',
    description: 'Les opérations (achat, vente, dépôt, réclamation) sont suspendues.',
  }),
});

const SCENARIO_STORAGE_KEY = 'valorim:mock-scenario';

function loadScenario() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const saved = sessionStorage.getItem(SCENARIO_STORAGE_KEY);
      if (saved && Object.prototype.hasOwnProperty.call(MOCK_SCENARIOS, saved)) return saved;
    }
  } catch {
    /* sessionStorage indisponible : on garde le scénario par défaut */
  }
  return 'default';
}

function persistScenario(name) {
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(SCENARIO_STORAGE_KEY, name);
  } catch {
    /* ignore */
  }
}

let currentScenario = loadScenario();
/** Base de démonstration unique, mutée par les services mock. */
const db = createInitialMockDb();
// Le scénario est persisté en sessionStorage : on réapplique son effet à la base neuve.
db.paused = currentScenario === 'contractPaused';

/* -------------------------------------------------------------------------- */
/*  Scénarios                                                                 */
/* -------------------------------------------------------------------------- */

/** @returns {string} nom du scénario actif. */
export function getMockScenario() {
  return currentScenario;
}

/**
 * Change le scénario de démonstration actif.
 * @param {'default'|'walletNotInstalled'|'wrongNetwork'|'userRejects'|'txFails'|'emptyMarketplace'|'slowNetwork'} name
 */
export function setMockScenario(name) {
  if (!Object.prototype.hasOwnProperty.call(MOCK_SCENARIOS, name)) {
    throw new Web3Error(
      ERROR_CODES.INVALID_INPUT,
      `Scénario de démonstration inconnu : « ${name} ».`,
    );
  }
  currentScenario = name;
  db.wallet.chainOverride = null;
  db.paused = name === 'contractPaused';
  if (name === 'walletNotInstalled') {
    db.wallet.connected = false;
  }
  persistScenario(name);

  // Notifie les abonnés « wallet » simulés
  emitWalletEvent('accountsChanged', db.wallet.connected ? [db.wallet.address] : []);
  emitWalletEvent('chainChanged', getMockNetwork().chainId);

  // Notifie les hooks de données pour qu'ils se rafraîchissent
  dispatchScenarioChanged(name);
  return name;
}

function dispatchScenarioChanged(scenario) {
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(
        new CustomEvent('valorim:mock-scenario-changed', { detail: { scenario } }),
      );
    }
  } catch {
    /* environnement sans window */
  }
}

/* -------------------------------------------------------------------------- */
/*  État en mémoire                                                           */
/* -------------------------------------------------------------------------- */

/** Accès direct à la base mutable (réservé aux fichiers __mocks__). */
export function getMockDb() {
  return db;
}

/** Réinitialise la base de démonstration (biens, soldes, distributions, portefeuille). */
export function resetMockDb() {
  resetMockDbInPlace(db);
  dispatchScenarioChanged(currentScenario);
  return db;
}

/* -------------------------------------------------------------------------- */
/*  Wallet simulé : événements                                                */
/* -------------------------------------------------------------------------- */

const walletListeners = new Set();

export function subscribeMockWalletEvents(listener) {
  if (typeof listener !== 'function') return () => {};
  walletListeners.add(listener);
  return () => {
    walletListeners.delete(listener);
  };
}

export function emitWalletEvent(type, payload) {
  walletListeners.forEach((listener) => {
    try {
      if (type === 'accountsChanged') listener.onAccountsChanged?.(payload);
      if (type === 'chainChanged') listener.onChainChanged?.(payload);
    } catch (error) {
      console.error('[mock] erreur dans un listener wallet', error);
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  Réseau simulé                                                             */
/* -------------------------------------------------------------------------- */

const UNEXPECTED_NETWORK = Object.freeze({
  chainId: 1,
  name: 'Ethereum Mainnet',
  isExpected: false,
});

/** Réseau courant du wallet simulé. */
export function getMockNetwork() {
  if (currentScenario === 'wrongNetwork' && db.wallet.chainOverride === null) {
    return { ...UNEXPECTED_NETWORK };
  }
  return {
    chainId: EXPECTED_NETWORK.chainId,
    name: EXPECTED_NETWORK.name,
    isExpected: true,
  };
}

/** Force le wallet simulé sur le réseau attendu (après changement de réseau réussi). */
export function forceExpectedNetwork() {
  db.wallet.chainOverride = EXPECTED_NETWORK.chainId;
}

/* -------------------------------------------------------------------------- */
/*  Délais & aléas                                                            */
/* -------------------------------------------------------------------------- */

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Simule un délai réseau.
 * @param {'call'|'wallet'|'mine'} [kind]
 */
export async function simulateDelay(kind = 'call') {
  let min = 300;
  let max = 1500;
  if (currentScenario === 'slowNetwork') {
    if (kind === 'mine') {
      min = 1000;
      max = 1600;
    } else if (kind === 'wallet') {
      min = 1200;
      max = 1900;
    } else {
      min = 2200;
      max = 3200;
    }
  } else if (kind === 'mine') {
    min = 450;
    max = 1000;
  } else if (kind === 'wallet') {
    min = 300;
    max = 750;
  }
  await sleep(randomInt(min, max));
}

/** Génère un hash de transaction factice (32 octets hexadécimaux). */
export function randomTxHash() {
  const bytes = new Uint8Array(32);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return `0x${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

/* -------------------------------------------------------------------------- */
/*  Contrôles communs                                                         */
/* -------------------------------------------------------------------------- */

const ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

export function isAddress(address) {
  return typeof address === 'string' && ADDRESS_PATTERN.test(address.trim());
}

/** Valide une adresse Ethereum et la retourne en minuscules. */
export function requireAddress(address, label = 'adresse') {
  if (!isAddress(address)) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, `L'${label} fournie est invalide.`);
  }
  return address.trim().toLowerCase();
}

/** Retrouve un bien ou lève une Web3Error. */
export function requireProperty(propertyId) {
  if (propertyId === undefined || propertyId === null || String(propertyId).trim() === '') {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'Identifiant de bien manquant.');
  }
  const key = String(propertyId).trim();
  const property = db.properties.find((item) => item.propertyId === key);
  if (!property) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, `Le bien #${key} est introuvable.`);
  }
  return property;
}

/**
 * Démarre une transaction simulée : vérifie le wallet, le réseau et le scénario,
 * puis simule le temps de signature dans le wallet.
 * @returns {Promise<string>} adresse du signataire (en minuscules)
 */
export async function startTransaction() {
  if (currentScenario === 'walletNotInstalled') {
    throw new Web3Error(ERROR_CODES.WALLET_NOT_INSTALLED);
  }
  if (!db.wallet.connected) {
    throw new Web3Error(ERROR_CODES.WALLET_NOT_CONNECTED);
  }
  if (!getMockNetwork().isExpected) {
    throw new Web3Error(ERROR_CODES.WRONG_NETWORK);
  }
  if (db.paused) {
    throw new Web3Error(ERROR_CODES.CONTRACT_PAUSED);
  }
  await simulateDelay('wallet');
  if (currentScenario === 'userRejects') {
    throw new Web3Error(ERROR_CODES.USER_REJECTED);
  }
  return db.wallet.address.toLowerCase();
}

/** Simule l'attente de confirmation on-chain. */
export async function waitForMining() {
  await simulateDelay('mine');
  if (currentScenario === 'txFails') {
    throw new Web3Error(ERROR_CODES.TX_REVERTED);
  }
}

/** Convertit les montants internes d'un bien en objet public (Property). */
export function toPublicProperty(property) {
  const db = getMockDb();
  const viewer = db.wallet.connected ? db.wallet.address : null;
  const total = BigInt(property.totalTokens);
  const activeListings = getActiveListings(property);
  const available = activeListings.reduce((sum, listing) => sum + BigInt(listing.quantity), 0n);
  const sold = total > available ? total - available : 0n;
  const cheapestPrice = activeListings[0]?.pricePerShareWei ?? '0';
  return {
    propertyId: property.propertyId,
    title: property.name,
    location: property.location,
    metadataURI: property.metadataURI,
    imageUrl: property.imageUrl,
    gallery: Array.isArray(property.gallery) ? [...property.gallery] : [property.imageUrl],
    description: property.description,
    totalTokens: total.toString(),
    soldTokens: sold.toString(),
    availableTokens: available.toString(),
    pricePerToken: String(cheapestPrice),
    priceCurrency: 'ETH',
    isPublished: activeListings.length > 0,
    expectedYieldPercent:
      property.expectedYieldPercent === null || property.expectedYieldPercent === undefined
        ? null
        : Number(property.expectedYieldPercent),
    propertyType: property.propertyType,
    createdAt: property.createdAt,
    listings: activeListings.map((listing) => toPublicListing(listing, viewer)),
  };
}

/** Compare deux annonces par prix croissant (puis par id). */
export function compareListingPrice(a, b) {
  const priceA = BigInt(a.pricePerShareWei ?? '0');
  const priceB = BigInt(b.pricePerShareWei ?? '0');
  if (priceA === priceB) return Number(a.listingId) - Number(b.listingId);
  return priceA < priceB ? -1 : 1;
}

/** Annonces actives (quantité > 0) d'un bien, triées par prix croissant. */
export function getActiveListings(property) {
  return [...(property?.listings ?? [])]
    .filter((listing) => BigInt(listing.quantity ?? '0') > 0n)
    .sort(compareListingPrice);
}

/** Convertit une annonce interne en objet public (Listing). */
export function toPublicListing(listing, viewerAddress = null) {
  const viewer = viewerAddress ? String(viewerAddress).toLowerCase() : null;
  return {
    listingId: String(listing.listingId),
    seller: listing.seller,
    propertyId: String(listing.propertyId),
    quantity: String(listing.quantity),
    pricePerShareWei: String(listing.pricePerShareWei),
    pricePerShareEth: formatTokenAmount(listing.pricePerShareWei, 18, {
      maximumFractionDigits: 18,
    }),
    isMine: Boolean(viewer && listing.seller === viewer),
  };
}

/** Convertit une distribution interne en objet public (Distribution). */
export function toPublicDistribution(distribution, account) {
  const key = account ? String(account).toLowerCase() : null;
  const claim = key ? distribution.claims?.[key] : null;
  const claimed = Boolean(claim?.claimed);
  const pending = claim && !claimed ? claim.amount : '0';
  return {
    distributionId: distribution.distributionId,
    propertyId: distribution.propertyId,
    totalAmount: distribution.totalAmount,
    totalEligible: distribution.totalEligible,
    snapshotBlock: distribution.snapshotBlock,
    timestamp: distribution.timestamp,
    totalClaimed: distribution.totalClaimed,
    myPending: pending || '0',
    hasClaimed: claimed,
    // Champs optionnels (extensions d'affichage, utiles au tableau de bord et à l'admin)
    myClaimed: claimed ? claim.amount : '0',
    claimedAt: claimed ? claim.claimedAt : null,
    claimTxHash: claimed ? claim.claimTxHash : null,
    txHash: distribution.txHash,
  };
}

export default {
  MOCK_SCENARIOS,
  getMockScenario,
  setMockScenario,
  getMockDb,
  resetMockDb,
  subscribeMockWalletEvents,
  emitWalletEvent,
  getMockNetwork,
  forceExpectedNetwork,
  simulateDelay,
  randomTxHash,
  requireAddress,
  requireProperty,
  startTransaction,
  waitForMining,
};
