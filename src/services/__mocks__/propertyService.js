/**
 * MOCK — propertyService (contrat de biens)
 *
 * État conservé en mémoire : acheter des parts modifie réellement le stock du bien,
 * le solde du token de paiement et le portefeuille de l'acheteur.
 *
 * Correspondance façade → contrat (CONTRACT_NAMES.property) :
 *   getListedProperties  → getListedProperties()
 *   getProperty          → getProperty(propertyId)
 *   getAvailableTokens   → getAvailableTokens(propertyId)
 *   buyTokens            → buyTokens(propertyId, amount)  [transaction]
 *   getTokenBalance      → getTokenBalance(propertyId, account)
 *   getPortfolio         → getPortfolio(account)
 *   getAdminProperties   → getAllProperties()             [extension admin]
 *   createProperty       → createProperty(...)             [admin — transaction]
 *   publishProperty      → publishProperty(propertyId)     [admin — transaction]
 */

import { CONTRACT_NAMES } from '../contractNames.js';
import { ERROR_CODES, Web3Error } from '../errors.js';
import { formatCurrency } from '../../lib/format.js';
import {
  PAYMENT_TOKEN_DECIMALS,
  PAYMENT_TOKEN_SYMBOL,
} from '../mockData.js';
import {
  getMockDb,
  getMockScenario,
  requireAddress,
  requireProperty,
  simulateDelay,
  startTransaction,
  toPublicProperty,
  waitForMining,
  randomTxHash,
} from './mockRuntime.js';

const PROPERTY_FN = CONTRACT_NAMES.property;
const DEFAULT_PROPERTY_IMAGE = '/images/placeholder-property.svg';

/* -------------------------------------------------------------------------- */
/*  Helpers internes                                                          */
/* -------------------------------------------------------------------------- */

function parseQuantity(amount) {
  const text = typeof amount === 'number' ? String(amount) : String(amount ?? '').trim();
  if (!/^\d+$/.test(text)) {
    throw new Web3Error(
      ERROR_CODES.INVALID_INPUT,
      'La quantité de parts doit être un nombre entier positif.',
    );
  }
  const quantity = BigInt(text);
  if (quantity <= 0n) {
    throw new Web3Error(
      ERROR_CODES.INVALID_INPUT,
      'La quantité de parts doit être supérieure à zéro.',
    );
  }
  if (quantity > 1_000_000_000n) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'La quantité de parts demandée est trop élevée.');
  }
  return quantity;
}

function parseRawAmount(pricePerToken) {
  const text = String(pricePerToken ?? '').trim();
  if (!/^\d+$/.test(text) || BigInt(text) <= 0n) {
    throw new Web3Error(
      ERROR_CODES.INVALID_INPUT,
      'Le prix par part doit être un entier positif exprimé en unité minimale.',
    );
  }
  return BigInt(text);
}

function requireAdmin() {
  const db = getMockDb();
  if (!db.wallet.connected) throw new Web3Error(ERROR_CODES.WALLET_NOT_CONNECTED);
  if (!db.admins.includes(db.wallet.address.toLowerCase())) {
    throw new Web3Error(ERROR_CODES.UNAUTHORIZED);
  }
}

function sortByPropertyId(a, b) {
  return Number(a.propertyId) - Number(b.propertyId);
}

/* -------------------------------------------------------------------------- */
/*  Lectures                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * @contract getListedProperties
 * @returns {Promise<import('../index.js').Property[]>}
 */
async function getListedProperties() {
  await simulateDelay();
  if (getMockScenario() === 'emptyMarketplace') return [];
  const db = getMockDb();
  return db.properties
    .filter((property) => property.isPublished)
    .sort(sortByPropertyId)
    .map(toPublicProperty);
}

/**
 * @contract getProperty
 * @param {string} propertyId
 */
async function getProperty(propertyId) {
  await simulateDelay();
  const property = requireProperty(propertyId);
  return toPublicProperty(property);
}

/**
 * @contract getAvailableTokens
 * @param {string} propertyId
 * @returns {Promise<string>} nombre de parts encore disponibles
 */
async function getAvailableTokens(propertyId) {
  await simulateDelay();
  const property = requireProperty(propertyId);
  const available = BigInt(property.totalTokens) - BigInt(property.soldTokens);
  return (available > 0n ? available : 0n).toString();
}

/**
 * @contract getTokenBalance
 * @param {string} propertyId
 * @param {string} account
 * @returns {Promise<string>}
 */
async function getTokenBalance(propertyId, account) {
  await simulateDelay();
  const property = requireProperty(propertyId);
  const key = requireAddress(account, 'adresse du portefeuille');
  const db = getMockDb();
  return String(db.holdings[key]?.[property.propertyId] ?? 0);
}

/**
 * @contract getPortfolio
 * @param {string} account
 * @returns {Promise<Array<{property: object, balance: string, ownershipPercent: number}>>}
 */
async function getPortfolio(account) {
  await simulateDelay();
  const key = requireAddress(account, 'adresse du portefeuille');
  const db = getMockDb();
  const positions = db.holdings[key] ?? {};

  return Object.entries(positions)
    .map(([propertyId, balance]) => {
      const property = db.properties.find((item) => item.propertyId === String(propertyId));
      if (!property) return null;
      const quantity = BigInt(balance ?? 0);
      if (quantity <= 0n) return null;
      const total = BigInt(property.totalTokens);
      const ownershipPercent = Number((quantity * 1_000_000n) / total) / 10_000;
      return {
        property: toPublicProperty(property),
        balance: quantity.toString(),
        ownershipPercent,
      };
    })
    .filter(Boolean)
    .sort((a, b) => sortByPropertyId(a.property, b.property));
}

/**
 * Extension admin : tous les biens (publiés et brouillons), du plus récent au plus ancien.
 * @contract getAllProperties
 */
async function getAdminProperties() {
  await simulateDelay();
  requireAdmin();
  const db = getMockDb();
  return [...db.properties]
    .sort((a, b) => Number(b.propertyId) - Number(a.propertyId))
    .map(toPublicProperty);
}

/* -------------------------------------------------------------------------- */
/*  Transactions                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Achat de parts. Scénarios : userRejects (avant soumission), txFails (revert après soumission).
 * @contract buyTokens
 * @param {string|number} propertyId
 * @param {number|string} amount nombre entier de parts
 * @param {{onSubmitted?: (txHash: string) => void}} [options]
 * @returns {Promise<{txHash: string}>}
 */
async function buyTokens(propertyId, amount, options = {}) {
  const { onSubmitted } = options;
  const quantity = parseQuantity(amount);

  const buyer = await startTransaction();
  const db = getMockDb();
  const property = requireProperty(propertyId);

  if (!property.isPublished) {
    throw new Web3Error(
      ERROR_CODES.INVALID_INPUT,
      "Ce bien n'est pas encore ouvert à l'investissement.",
    );
  }

  const available = BigInt(property.totalTokens) - BigInt(property.soldTokens);
  if (quantity > available) {
    const remaining = available > 0n ? available.toString() : '0';
    throw new Web3Error(
      ERROR_CODES.TOKENS_UNAVAILABLE,
      available > 0n
        ? `Il ne reste que ${remaining} parts disponibles pour ce bien.`
        : "Toutes les parts de ce bien ont déjà été vendues.",
    );
  }

  const cost = quantity * BigInt(property.pricePerToken);
  const balance = BigInt(db.tokenBalances[buyer] ?? '0');
  if (balance < cost) {
    const missing = cost - balance;
    const missingText = formatCurrency(missing.toString(), {
      decimals: PAYMENT_TOKEN_DECIMALS,
      symbol: PAYMENT_TOKEN_SYMBOL,
    });
    throw new Web3Error(
      ERROR_CODES.INSUFFICIENT_FUNDS,
      `Solde insuffisant : il vous manque ${missingText} pour cet achat.`,
    );
  }

  // Signature accordée → la transaction part sur le réseau
  const txHash = randomTxHash();
  onSubmitted?.(txHash);

  // Attente de confirmation (peut échouer : scénario txFails), puis mutations
  await waitForMining();

  property.soldTokens = (BigInt(property.soldTokens) + quantity).toString();
  property.availableTokens = (BigInt(property.totalTokens) - BigInt(property.soldTokens)).toString();
  db.tokenBalances[buyer] = (balance - cost).toString();
  db.holdings[buyer] = db.holdings[buyer] ?? {};
  db.holdings[buyer][property.propertyId] = (
    BigInt(db.holdings[buyer][property.propertyId] ?? 0) + quantity
  ).toString();

  return { txHash };
}

/**
 * Création d'un bien (brouillon non publié).
 * @contract createProperty
 * @param {{title: string, location: string, metadataURI: string, totalTokens: string|number, pricePerToken: string, imageUrl?: string, description?: string, propertyType?: string, expectedYieldPercent?: number|null}} input
 * @returns {Promise<object>} le bien créé (Property)
 */
async function createProperty(input = {}) {
  const title = String(input.title ?? '').trim();
  const location = String(input.location ?? '').trim();
  if (title.length < 3) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'Le titre du bien est requis (3 caractères minimum).');
  }
  if (location.length < 3) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'La localisation du bien est requise (3 caractères minimum).');
  }

  const totalText = String(input.totalTokens ?? '').trim();
  if (!/^\d+$/.test(totalText) || BigInt(totalText) <= 0n || BigInt(totalText) > 10_000_000n) {
    throw new Web3Error(
      ERROR_CODES.INVALID_INPUT,
      'Le nombre total de parts doit être un entier compris entre 1 et 10 000 000.',
    );
  }
  const pricePerToken = parseRawAmount(input.pricePerToken);

  let expectedYieldPercent = null;
  if (input.expectedYieldPercent !== undefined && input.expectedYieldPercent !== null && input.expectedYieldPercent !== '') {
    const parsedYield = Number(input.expectedYieldPercent);
    if (!Number.isFinite(parsedYield) || parsedYield < 0 || parsedYield > 100) {
      throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'Le rendement indicatif doit être compris entre 0 et 100 %.');
    }
    expectedYieldPercent = parsedYield;
  }

  const imageUrl =
    typeof input.imageUrl === 'string' && input.imageUrl.trim()
      ? input.imageUrl.trim()
      : DEFAULT_PROPERTY_IMAGE;
  const metadataURI =
    typeof input.metadataURI === 'string' && input.metadataURI.trim()
      ? input.metadataURI.trim()
      : `ipfs://valorim-demo/properties/draft-${Date.now()}.json`;

  await startTransaction();
  await waitForMining();

  const db = getMockDb();
  const propertyId = String(db.nextPropertyId);
  db.nextPropertyId += 1;

  const property = {
    propertyId,
    title,
    location,
    metadataURI,
    imageUrl,
    gallery: [imageUrl],
    description: String(input.description ?? '').trim(),
    totalTokens: BigInt(totalText).toString(),
    soldTokens: '0',
    availableTokens: BigInt(totalText).toString(),
    pricePerToken: pricePerToken.toString(),
    isPublished: false,
    expectedYieldPercent,
    propertyType: String(input.propertyType ?? 'Autre').trim() || 'Autre',
    createdAt: new Date().toISOString(),
  };
  db.properties.push(property);
  return toPublicProperty(property);
}

/**
 * Publication d'un bien (le rend visible dans la marketplace).
 * @contract publishProperty
 * @param {string} propertyId
 * @returns {Promise<object>} le bien publié
 */
async function publishProperty(propertyId) {
  await startTransaction();
  const property = requireProperty(propertyId);
  if (property.isPublished) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'Ce bien est déjà publié dans la marketplace.');
  }
  await waitForMining();
  property.isPublished = true;
  return toPublicProperty(property);
}

/* -------------------------------------------------------------------------- */
/*  Façade                                                                    */
/* -------------------------------------------------------------------------- */

export const propertyService = {
  // Lecture
  getListedProperties,
  getProperty,
  getAvailableTokens,
  getTokenBalance,
  getPortfolio,
  getAdminProperties,
  // Écriture
  buyTokens,
  createProperty,
  publishProperty,
  // Regroupement admin (pratique pour les écrans d'administration)
  admin: {
    getProperties: getAdminProperties,
    createProperty,
    publishProperty,
  },
  /** Noms de contrat utilisés par ce service (documentation / débogage). */
  contractNames: PROPERTY_FN,
};

export { setMockScenario, getMockScenario, MOCK_SCENARIOS } from './mockRuntime.js';
export default propertyService;
