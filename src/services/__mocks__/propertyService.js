/**
 * MOCK — propertyService (contrats RealEstateToken + Marketplace)
 *
 * Modèle réel : un bien ne porte ni prix ni stock. Le prix et le stock viennent
 * des ANNONCES du marché secondaire (`property.listings`).
 *
 * Correspondance façade → contrats (CONTRACT_NAMES.property / marketplace) :
 *   getListedProperties  → getListings() agrégé (annonces actives)
 *   getProperty          → getProperty(propertyId)
 *   getAvailableTokens   → somme des quantités des annonces actives
 *   getListings          → getListings(propertyId)                     [NOUVEAU]
 *   buyTokens            → buyShares(listingId, quantity) { value: prix × quantité }
 *   sellShares           → setApprovalForAll puis createListing        [NOUVEAU, 2 étapes]
 *   cancelListing        → cancelListing(listingId)                    [NOUVEAU]
 *   getTokenBalance      → getTokenBalance(propertyId, account)
 *   getPortfolio         → getPortfolio(account)
 *   getAdminProperties   → getAllProperties()                          [extension admin]
 *   createProperty       → createProperty(name, location, metadataURI, totalSupply, initialHolder) [admin]
 *   publishProperty      → createListing(...)                          [admin, 2 étapes]
 */

import { CONTRACT_NAMES } from '../contractNames.js';
import { ERROR_CODES, Web3Error } from '../errors.js';
import { formatEthAmount, parseEthAmount } from '../../lib/format.js';
import {
  getActiveListings,
  getMockDb,
  getMockScenario,
  requireAddress,
  requireProperty,
  simulateDelay,
  startTransaction,
  toPublicListing,
  toPublicProperty,
  waitForMining,
  randomTxHash,
} from './mockRuntime.js';

const PROPERTY_FN = CONTRACT_NAMES.property;
const MARKETPLACE_FN = CONTRACT_NAMES.marketplace;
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

function parsePriceEth(pricePerShareEth) {
  const text = String(pricePerShareEth ?? '').trim();
  if (!text) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'Le prix par part est requis.');
  }
  try {
    return parseEthAmount(text);
  } catch {
    throw new Web3Error(
      ERROR_CODES.INVALID_INPUT,
      'Le prix par part doit être un montant en ETH supérieur à zéro (ex. 0,25).',
    );
  }
}

function requireAdmin() {
  const db = getMockDb();
  if (!db.wallet.connected) throw new Web3Error(ERROR_CODES.WALLET_NOT_CONNECTED);
  const key = db.wallet.address.toLowerCase();
  const isOwner = key === String(db.propertyOwner || '').toLowerCase();
  if (!isOwner && !db.admins.includes(key)) {
    throw new Web3Error(ERROR_CODES.UNAUTHORIZED);
  }
  return key;
}

function sortByPropertyId(a, b) {
  return Number(a.propertyId) - Number(b.propertyId);
}

function findListing(listingId) {
  const db = getMockDb();
  for (const property of db.properties) {
    const listing = (property.listings ?? []).find(
      (item) => String(item.listingId) === String(listingId),
    );
    if (listing) return { property, listing };
  }
  throw new Web3Error(ERROR_CODES.INVALID_INPUT, `L'annonce #${listingId} est introuvable.`);
}

function adjustHolding(account, propertyId, delta) {
  const db = getMockDb();
  db.holdings[account] = db.holdings[account] ?? {};
  const next = BigInt(db.holdings[account][propertyId] ?? 0) + delta;
  db.holdings[account][propertyId] = (next > 0n ? next : 0n).toString();
}

/* -------------------------------------------------------------------------- */
/*  Lectures                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * @contract getListings (agrégé)
 * @returns {Promise<import('../index.js').Property[]>}
 */
async function getListedProperties() {
  await simulateDelay();
  if (getMockScenario() === 'emptyMarketplace') return [];
  const db = getMockDb();
  return db.properties
    .filter((property) => getActiveListings(property).length > 0)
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
 * @returns {Promise<string>} nombre de parts encore disponibles (annonces actives)
 */
async function getAvailableTokens(propertyId) {
  await simulateDelay();
  const property = requireProperty(propertyId);
  const available = getActiveListings(property).reduce(
    (sum, listing) => sum + BigInt(listing.quantity),
    0n,
  );
  return available.toString();
}

/**
 * Annonces actives d'un bien, triées par prix croissant.
 * @contract getListings
 * @param {string} propertyId
 * @returns {Promise<import('../index.js').Listing[]>}
 */
async function getListings(propertyId) {
  await simulateDelay();
  const property = requireProperty(propertyId);
  const viewer = getMockDb().wallet.connected ? getMockDb().wallet.address : null;
  return getActiveListings(property).map((listing) => toPublicListing(listing, viewer));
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
      const ownershipPercent =
        total > 0n ? Number((quantity * 1_000_000n) / total) / 10_000 : 0;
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
 * Achat de parts sur l'annonce active la moins chère.
 * Scénarios : userRejects (avant soumission), txFails (revert après soumission).
 * @contract buyShares(listingId, quantity) payable
 * @param {string|number} propertyId
 * @param {number|string} amount nombre entier de parts
 * @param {{onSubmitted?: (txHash: string) => void}} [options]
 * @returns {Promise<{txHash: string, listingId: string, quantity: string, totalPaidWei: string}>}
 */
async function buyTokens(propertyId, amount, options = {}) {
  const { onSubmitted } = options;
  const quantity = parseQuantity(amount);

  const buyer = await startTransaction();
  const db = getMockDb();
  const property = requireProperty(propertyId);

  const listings = getActiveListings(property);
  if (listings.length === 0) {
    throw new Web3Error(
      ERROR_CODES.TOKENS_UNAVAILABLE,
      "Aucune annonce active pour ce bien : les parts ne sont pas disponibles à l'achat.",
    );
  }

  const listing = listings[0];
  const listingQuantity = BigInt(listing.quantity);
  if (quantity > listingQuantity) {
    throw new Web3Error(
      ERROR_CODES.TOKENS_UNAVAILABLE,
      `Il ne reste que ${listingQuantity.toString()} parts disponibles sur cette annonce.`,
    );
  }

  const cost = quantity * BigInt(listing.pricePerShareWei);
  const ethBalance = BigInt(db.ethBalances[buyer] ?? '0');
  if (ethBalance < cost) {
    throw new Web3Error(
      ERROR_CODES.INSUFFICIENT_FUNDS,
      `Solde ETH insuffisant : il vous manque ${formatEthAmount(
        (cost - ethBalance).toString(),
      )} pour cet achat.`,
    );
  }

  // Signature accordée → la transaction part sur le réseau (value = prix × quantité).
  const txHash = randomTxHash();
  onSubmitted?.(txHash);

  await waitForMining();

  // Effets de buyShares : l'annonce diminue, les parts passent du vendeur à l'acheteur.
  listing.quantity = (listingQuantity - quantity).toString();
  db.ethBalances[buyer] = (ethBalance - cost).toString();
  const sellerKey = listing.seller;
  db.ethBalances[sellerKey] = (BigInt(db.ethBalances[sellerKey] ?? '0') + cost).toString();
  adjustHolding(sellerKey, property.propertyId, -quantity);
  adjustHolding(buyer, property.propertyId, quantity);

  return {
    txHash,
    listingId: listing.listingId,
    quantity: quantity.toString(),
    totalPaidWei: cost.toString(),
  };
}

/**
 * Mise en vente de parts : 1) autorisation du marché, 2) publication de l'annonce.
 * @contract setApprovalForAll puis createListing
 * @param {{propertyId: string, quantity: number|string, pricePerShareEth: string|number}} input
 * @param {{onStep?: (step: {step: 1|2, status: 'pending'|'done'|'error'}) => void, onSubmitted?: (txHash: string) => void}} [options]
 * @returns {Promise<{listingId: string, txHash: string}>}
 */
async function sellShares(input = {}, options = {}) {
  const { onStep, onSubmitted } = options;
  const quantity = parseQuantity(input.quantity);
  const priceWei = parsePriceEth(input.pricePerShareEth);

  const seller = await startTransaction();
  const db = getMockDb();
  const property = requireProperty(input.propertyId);

  const held = BigInt(db.holdings[seller]?.[property.propertyId] ?? 0);
  if (held < quantity) {
    throw new Web3Error(
      ERROR_CODES.SELLER_BALANCE_TOO_LOW,
      `Vous ne détenez que ${held.toString()} part(s) de ce bien.`,
    );
  }

  let currentStep = 1;
  try {
    // Étape 1 : setApprovalForAll(marketplace, true)
    onStep?.({ step: 1, status: 'pending' });
    const approvalHash = randomTxHash();
    onSubmitted?.(approvalHash);
    await waitForMining();
    onStep?.({ step: 1, status: 'done' });

    // Étape 2 : createListing(propertyId, quantity, price)
    currentStep = 2;
    onStep?.({ step: 2, status: 'pending' });
    const txHash = randomTxHash();
    onSubmitted?.(txHash);
    await waitForMining();

    const listingId = String(db.nextListingId);
    db.nextListingId += 1;
    property.listings.push({
      listingId,
      seller,
      propertyId: property.propertyId,
      quantity: quantity.toString(),
      pricePerShareWei: priceWei,
    });
    onStep?.({ step: 2, status: 'done' });
    return { listingId, txHash };
  } catch (error) {
    onStep?.({ step: currentStep, status: 'error' });
    throw error;
  }
}

/**
 * Annulation d'une annonce par son vendeur.
 * @contract cancelListing
 * @param {string} listingId
 * @returns {Promise<{txHash: string, listingId: string}>}
 */
async function cancelListing(listingId) {
  const seller = await startTransaction();
  const { listing } = findListing(listingId);
  if (listing.seller !== seller) {
    throw new Web3Error(
      ERROR_CODES.UNAUTHORIZED,
      "Seul le vendeur de l'annonce peut l'annuler.",
    );
  }
  if (BigInt(listing.quantity) <= 0n) {
    throw new Web3Error(ERROR_CODES.LISTING_INACTIVE);
  }

  const txHash = randomTxHash();
  await waitForMining();
  listing.quantity = '0';
  return { txHash, listingId: String(listingId) };
}

/**
 * Création d'un bien (aucune annonce associée).
 * @contract createProperty(name, location, metadataURI, totalSupply, initialHolder)
 * @param {{title?: string, name?: string, location: string, metadataURI?: string, totalTokens: string|number, initialHolder?: string, imageUrl?: string, description?: string, propertyType?: string, expectedYieldPercent?: number|null}} input
 * @returns {Promise<object>} le bien créé (Property)
 */
async function createProperty(input = {}) {
  const title = String(input.title ?? input.name ?? '').trim();
  const location = String(input.location ?? '').trim();
  if (title.length < 3) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'Le nom du bien est requis (3 caractères minimum).');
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

  const signer = await startTransaction();
  const holder = input.initialHolder
    ? requireAddress(input.initialHolder, 'adresse du détenteur initial')
    : signer;

  const imageUrl =
    typeof input.imageUrl === 'string' && input.imageUrl.trim()
      ? input.imageUrl.trim()
      : DEFAULT_PROPERTY_IMAGE;
  const metadataURI =
    typeof input.metadataURI === 'string' && input.metadataURI.trim()
      ? input.metadataURI.trim()
      : `ipfs://valorim-demo/properties/draft-${Date.now()}.json`;

  await waitForMining();

  const db = getMockDb();
  const propertyId = String(db.nextPropertyId);
  db.nextPropertyId += 1;

  const property = {
    propertyId,
    name: title,
    location,
    metadataURI,
    imageUrl,
    gallery: [imageUrl],
    description: String(input.description ?? '').trim(),
    totalTokens: BigInt(totalText).toString(),
    expectedYieldPercent:
      input.expectedYieldPercent === undefined || input.expectedYieldPercent === null
        ? null
        : Number(input.expectedYieldPercent),
    propertyType: String(input.propertyType ?? 'Autre').trim() || 'Autre',
    createdAt: new Date().toISOString(),
    initialHolder: holder,
    listings: [],
  };
  db.properties.push(property);
  adjustHolding(holder, propertyId, BigInt(totalText));
  return toPublicProperty(property);
}

/**
 * Publication d'une annonce pour un bien (le rend visible dans la marketplace).
 * 1) autorisation du marché, 2) createListing.
 * @contract setApprovalForAll puis createListing
 * @param {string} propertyId
 * @param {{quantity: number|string, pricePerShareEth: string|number}} input
 * @param {{onStep?: (step: {step: 1|2, status: 'pending'|'done'|'error'}) => void, onSubmitted?: (txHash: string) => void}} [options]
 * @returns {Promise<object>} le bien publié
 */
async function publishProperty(propertyId, input = {}, options = {}) {
  const { onStep, onSubmitted } = options;
  const quantity = parseQuantity(input.quantity);
  const priceWei = parsePriceEth(input.pricePerShareEth);

  const signer = await startTransaction();
  requireAdmin();
  const db = getMockDb();
  const property = requireProperty(propertyId);
  const seller = property.initialHolder
    ? requireAddress(property.initialHolder, 'adresse du détenteur initial')
    : signer;

  const held = BigInt(db.holdings[seller]?.[property.propertyId] ?? 0);
  if (held < quantity) {
    throw new Web3Error(
      ERROR_CODES.SELLER_BALANCE_TOO_LOW,
      `Le détenteur ne possède que ${held.toString()} part(s) de ce bien.`,
    );
  }

  let currentStep = 1;
  try {
    onStep?.({ step: 1, status: 'pending' });
    onSubmitted?.(randomTxHash());
    await waitForMining();
    onStep?.({ step: 1, status: 'done' });

    currentStep = 2;
    onStep?.({ step: 2, status: 'pending' });
    onSubmitted?.(randomTxHash());
    await waitForMining();

    const listingId = String(db.nextListingId);
    db.nextListingId += 1;
    property.listings.push({
      listingId,
      seller,
      propertyId: property.propertyId,
      quantity: quantity.toString(),
      pricePerShareWei: priceWei,
    });
    onStep?.({ step: 2, status: 'done' });
    return toPublicProperty(property);
  } catch (error) {
    onStep?.({ step: currentStep, status: 'error' });
    throw error;
  }
}

/* -------------------------------------------------------------------------- */
/*  Façade                                                                    */
/* -------------------------------------------------------------------------- */

export const propertyService = {
  // Lecture
  getListedProperties,
  getProperty,
  getAvailableTokens,
  getListings,
  getTokenBalance,
  getPortfolio,
  getAdminProperties,
  // Écriture
  buyTokens,
  sellShares,
  cancelListing,
  createProperty,
  publishProperty,
  // Regroupement admin (pratique pour les écrans d'administration)
  admin: {
    getProperties: getAdminProperties,
    createProperty,
    publishProperty,
  },
  /** Noms de contrat utilisés par ce service (documentation / débogage). */
  contractNames: { ...PROPERTY_FN, marketplace: MARKETPLACE_FN },
};

export { setMockScenario, getMockScenario, MOCK_SCENARIOS } from './mockRuntime.js';
export default propertyService;
