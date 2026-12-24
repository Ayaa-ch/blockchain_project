/**
 * SERVICE RÉEL — propertyService (RealEstateToken + Marketplace, Ethers v6)
 *
 * Utilisé quand VITE_USE_MOCKS=false. Même façade que __mocks__/propertyService.js.
 *
 * Modèle réel : un bien n'a NI prix NI stock. Prix et stock viennent des ANNONCES du Marketplace.
 * Les champs d'affichage (image, description, type, rendement) ne sont pas dans le contrat :
 * ils sont lus dans le JSON pointé par `metadataURI` (ipfs://, https://, data:) avec repli sûr.
 *
 * Rappels : prix en ETH (wei), revenus en MRI, balanceOf(account, id), montants en chaînes.
 */

import { formatEther, getAddress, parseEther } from 'ethers';
import env from '../config/env.js';
import { ERROR_CODES, Web3Error } from './errors.js';
import { encodeMetadataUri, readMetadata, resolveIpfsUri as resolveUri } from './ipfs.js';
import { walletService } from './walletService.js';
import {
  addresses,
  contracts,
  findEvent,
  getReadProvider,
  getSigner,
  parseId,
  parsePositiveInteger,
  requireAccount,
  sendAndWait,
  toWeb3Error,
} from './web3Core.js';

const DEFAULT_IMAGE = '/images/placeholder-property.svg';
const MAX_SUPPLY = 10_000_000n;

/* -------------------------------------------------------------------------- */
/*  Annonces et biens                                                         */
/* -------------------------------------------------------------------------- */

const comparePrice = (a, b) => {
  const diff = BigInt(a.pricePerShareWei) - BigInt(b.pricePerShareWei);
  if (diff !== 0n) return diff < 0n ? -1 : 1;
  return Number(BigInt(a.listingId) - BigInt(b.listingId));
};

function toPublicListing(listing, viewer) {
  const seller = getAddress(listing.seller);
  return {
    listingId: listing.listingId.toString(),
    seller,
    propertyId: listing.propertyId.toString(),
    quantity: listing.quantity.toString(),
    pricePerShareWei: listing.pricePerShare.toString(),
    pricePerShareEth: formatEther(listing.pricePerShare),
    isMine: Boolean(viewer && seller.toLowerCase() === viewer.toLowerCase()),
  };
}

/** Toutes les annonces actives du Marketplace, triées par prix croissant. */
async function loadActiveListings() {
  const marketplace = contracts.marketplace();
  const ids = await marketplace.getActiveListingIds();
  const viewer = walletService.getConnectedAddress();
  const listings = await Promise.all(ids.map((id) => marketplace.getListing(id)));
  return listings
    .map((listing) => toPublicListing(listing, viewer))
    .filter((listing) => BigInt(listing.quantity) > 0n)
    .sort(comparePrice);
}

const listingsOf = (all, propertyId) => all.filter((listing) => listing.propertyId === String(propertyId));

/** Construit un Property (format de la façade) à partir du contrat + annonces + métadonnées. */
async function buildProperty(propertyId, activeListings) {
  const token = contracts.realEstateToken();
  const info = await token.getProperty(propertyId);
  const [supply, meta, issuer] = await Promise.all([
    token.getCurrentTotalSupply(propertyId),
    readMetadata(info.metadataURI),
    token.owner(),
  ]);

  const listings = listingsOf(activeListings, propertyId);
  const total = BigInt(supply);
  const available = listings.reduce((sum, listing) => sum + BigInt(listing.quantity), 0n);
  // Parts vendues = parts qui ne sont plus chez l'émetteur (propriétaire du contrat).
  // Les parts mises en annonce restent dans le wallet du vendeur tant qu'elles ne sont pas achetées.
  const issuerBalance = BigInt(await token.balanceOf(issuer, propertyId));
  const sold = total > issuerBalance ? total - issuerBalance : 0n;

  const imageUrl = resolveUri(meta?.imageUrl || meta?.image) || DEFAULT_IMAGE;
  const gallery =
    Array.isArray(meta?.gallery) && meta.gallery.length > 0
      ? meta.gallery.map(resolveUri)
      : [imageUrl];
  const yieldValue = meta?.expectedYieldPercent;

  return {
    propertyId: info.propertyId.toString(),
    title: info.name,
    location: info.location,
    metadataURI: info.metadataURI,
    imageUrl,
    gallery,
    description: String(meta?.description ?? ''),
    totalTokens: total.toString(),
    soldTokens: sold.toString(),
    availableTokens: available.toString(),
    pricePerToken: listings[0]?.pricePerShareWei ?? '0',
    priceCurrency: 'ETH',
    isPublished: listings.length > 0,
    expectedYieldPercent:
      yieldValue === undefined || yieldValue === null || Number.isNaN(Number(yieldValue))
        ? null
        : Number(yieldValue),
    propertyType: String(meta?.propertyType ?? 'Autre'),
    createdAt: meta?.createdAt ?? null,
    listings,
  };
}

async function propertyCount() {
  return Number(await contracts.realEstateToken().getPropertyCount());
}

const allIds = (count) => Array.from({ length: count }, (_, index) => index + 1);

/** Message « introuvable » homogène avec les mocks. */
function notFound(propertyId) {
  return new Web3Error(ERROR_CODES.INVALID_INPUT, `Le bien #${propertyId} est introuvable.`);
}

/* -------------------------------------------------------------------------- */
/*  Lectures                                                                  */
/* -------------------------------------------------------------------------- */

async function getListedProperties() {
  try {
    const listings = await loadActiveListings();
    const ids = [...new Set(listings.map((listing) => listing.propertyId))].sort(
      (a, b) => Number(a) - Number(b),
    );
    return await Promise.all(ids.map((id) => buildProperty(id, listings)));
  } catch (error) {
    throw toWeb3Error(error);
  }
}

async function getProperty(propertyId) {
  const id = parseId(propertyId, 'identifiant du bien');
  try {
    if (!(await contracts.realEstateToken().propertyExists(id))) throw notFound(propertyId);
    return await buildProperty(id, await loadActiveListings());
  } catch (error) {
    throw toWeb3Error(error);
  }
}

async function getAvailableTokens(propertyId) {
  const id = parseId(propertyId, 'identifiant du bien');
  try {
    const listings = listingsOf(await loadActiveListings(), id);
    return listings.reduce((sum, listing) => sum + BigInt(listing.quantity), 0n).toString();
  } catch (error) {
    throw toWeb3Error(error);
  }
}

async function getListings(propertyId) {
  const id = parseId(propertyId, 'identifiant du bien');
  try {
    return listingsOf(await loadActiveListings(), id);
  } catch (error) {
    throw toWeb3Error(error);
  }
}

async function getTokenBalance(propertyId, account) {
  const id = parseId(propertyId, 'identifiant du bien');
  const owner = requireAccount(account, 'adresse du portefeuille');
  try {
    return (await contracts.realEstateToken().balanceOf(owner, id)).toString();
  } catch (error) {
    throw toWeb3Error(error);
  }
}

async function getPortfolio(account) {
  const owner = requireAccount(account, 'adresse du portefeuille');
  try {
    const token = contracts.realEstateToken();
    const ids = allIds(await propertyCount());
    const balances = await Promise.all(ids.map((id) => token.balanceOf(owner, id)));
    const held = ids.map((id, i) => ({ id, balance: balances[i] })).filter((p) => p.balance > 0n);
    if (held.length === 0) return [];

    const listings = await loadActiveListings();
    const positions = await Promise.all(
      held.map(async ({ id, balance }) => {
        const property = await buildProperty(id, listings);
        const total = BigInt(property.totalTokens);
        return {
          property,
          balance: balance.toString(),
          ownershipPercent: total > 0n ? Number((balance * 1_000_000n) / total) / 10_000 : 0,
        };
      }),
    );
    return positions.sort((a, b) => Number(a.property.propertyId) - Number(b.property.propertyId));
  } catch (error) {
    throw toWeb3Error(error);
  }
}

/** Extension admin : tous les biens (brouillons inclus), du plus récent au plus ancien. */
async function getAdminProperties() {
  try {
    const listings = await loadActiveListings();
    const ids = allIds(await propertyCount()).reverse();
    return await Promise.all(ids.map((id) => buildProperty(id, listings)));
  } catch (error) {
    throw toWeb3Error(error);
  }
}

/* -------------------------------------------------------------------------- */
/*  Transactions                                                              */
/* -------------------------------------------------------------------------- */

function parsePriceWei(priceEth) {
  const text = String(priceEth ?? '').trim().replace(',', '.');
  if (!text) throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'Le prix par part est requis.');
  let wei;
  try {
    wei = parseEther(text);
  } catch {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'Le prix par part est invalide (18 décimales maximum).');
  }
  if (wei <= 0n) throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'Le prix par part doit être supérieur à zéro.');
  return wei;
}

/** Achat sur l'annonce active la moins chère (hors annonces du wallet) pouvant couvrir la quantité. */
async function buyTokens(propertyId, amount, options = {}) {
  const id = parseId(propertyId, 'identifiant du bien');
  const quantity = parsePositiveInteger(amount, 'quantité de parts');
  const signer = await getSigner();
  const buyer = await signer.getAddress();

  let listing;
  let cost;
  try {
    const allListings = listingsOf(await loadActiveListings(), id);
    const listings = allListings.filter(
      (item) => item.seller.toLowerCase() !== buyer.toLowerCase(),
    );
    if (listings.length === 0) {
      throw new Web3Error(
        ERROR_CODES.TOKENS_UNAVAILABLE,
        allListings.length > 0
          ? "La seule annonce active est la vôtre : connectez un autre wallet (investisseur) pour acheter ces parts."
          : "Aucune annonce active pour ce bien : les parts ne sont pas disponibles à l'achat.",
      );
    }
    listing = listings.find((item) => BigInt(item.quantity) >= quantity);
    if (!listing) {
      const max = listings.reduce((best, item) => (BigInt(item.quantity) > best ? BigInt(item.quantity) : best), 0n);
      throw new Web3Error(
        ERROR_CODES.TOKENS_UNAVAILABLE,
        `Il ne reste que ${max.toString()} parts disponibles sur une même annonce.`,
      );
    }
    cost = quantity * BigInt(listing.pricePerShareWei);
    const balance = await getReadProvider().getBalance(buyer);
    if (balance < cost) {
      throw new Web3Error(
        ERROR_CODES.INSUFFICIENT_FUNDS,
        `Solde ETH insuffisant : il vous manque ${formatEther(cost - balance)} ETH pour cet achat.`,
      );
    }
  } catch (error) {
    throw toWeb3Error(error);
  }

  const receipt = await sendAndWait(
    () => contracts.marketplace(signer).buyShares(BigInt(listing.listingId), quantity, { value: cost }),
    options.onSubmitted,
  );
  return {
    txHash: receipt.hash,
    listingId: listing.listingId,
    quantity: quantity.toString(),
    totalPaidWei: cost.toString(),
  };
}

/**
 * Étape 1 : autoriser le Marketplace (ignorée si déjà autorisé). Étape 2 : createListing.
 * @returns {Promise<{listingId: string, txHash: string}>}
 */
async function approveAndList({ propertyId, quantity, priceWei }, { onStep, onSubmitted } = {}) {
  const signer = await getSigner();
  const seller = await signer.getAddress();
  const token = contracts.realEstateToken(signer);
  const marketplace = contracts.marketplace(signer);

  let currentStep = 1;
  try {
    const held = await token.balanceOf(seller, propertyId);
    if (held < quantity) {
      throw new Web3Error(
        ERROR_CODES.SELLER_BALANCE_TOO_LOW,
        `Vous ne détenez que ${held.toString()} part(s) de ce bien.`,
      );
    }

    onStep?.({ step: 1, status: 'pending' });
    const approved = await token.isApprovedForAll(seller, addresses.marketplace());
    if (!approved) {
      await sendAndWait(() => token.setApprovalForAll(addresses.marketplace(), true), onSubmitted);
    }
    onStep?.({ step: 1, status: 'done' });

    currentStep = 2;
    onStep?.({ step: 2, status: 'pending' });
    const receipt = await sendAndWait(
      () => marketplace.createListing(propertyId, quantity, priceWei),
      onSubmitted,
    );
    const event = findEvent(receipt, marketplace, 'ListingCreated');
    onStep?.({ step: 2, status: 'done' });
    return { listingId: event ? event.args.listingId.toString() : '', txHash: receipt.hash };
  } catch (caught) {
    onStep?.({ step: currentStep, status: 'error' });
    throw toWeb3Error(caught);
  }
}

async function sellShares(input = {}, options = {}) {
  const propertyId = parseId(input.propertyId, 'identifiant du bien');
  const quantity = parsePositiveInteger(input.quantity, 'quantité de parts');
  const priceWei = parsePriceWei(input.pricePerShareEth);
  return approveAndList({ propertyId, quantity, priceWei }, options);
}

async function cancelListing(listingId) {
  const id = parseId(listingId, "identifiant de l'annonce");
  const signer = await getSigner();
  const receipt = await sendAndWait(() => contracts.marketplace(signer).cancelListing(id));
  return { txHash: receipt.hash, listingId: String(listingId) };
}

/** Admin (propriétaire du contrat) : crée un bien et mint les parts initiales. */
async function createProperty(input = {}, options = {}) {
  const name = String(input.title ?? input.name ?? '').trim();
  const location = String(input.location ?? '').trim();
  if (name.length < 3) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'Le nom du bien est requis (3 caractères minimum).');
  }
  if (location.length < 3) {
    throw new Web3Error(ERROR_CODES.INVALID_INPUT, 'La localisation du bien est requise (3 caractères minimum).');
  }
  const totalText = String(input.totalTokens ?? '').trim();
  if (!/^\d+$/.test(totalText) || BigInt(totalText) <= 0n || BigInt(totalText) > MAX_SUPPLY) {
    throw new Web3Error(
      ERROR_CODES.INVALID_INPUT,
      'Le nombre total de parts doit être un entier compris entre 1 et 10 000 000.',
    );
  }
  const supply = BigInt(totalText);

  const signer = await getSigner();
  const signerAddress = await signer.getAddress();
  const holder = input.initialHolder ? requireAccount(input.initialHolder, 'adresse du détenteur initial') : signerAddress;

  // Les champs d'affichage ne sont pas dans le contrat : on les range dans le JSON de métadonnées.
  let metadataURI = String(input.metadataURI ?? '').trim();
  if (!metadataURI) {
    const extras = {
      ...(input.imageUrl ? { imageUrl: String(input.imageUrl).trim() } : {}),
      ...(input.description ? { description: String(input.description).trim() } : {}),
      ...(input.propertyType ? { propertyType: String(input.propertyType).trim() } : {}),
      ...(input.expectedYieldPercent !== undefined && input.expectedYieldPercent !== null && input.expectedYieldPercent !== ''
        ? { expectedYieldPercent: Number(input.expectedYieldPercent) }
        : {}),
    };
    if (Object.keys(extras).length > 0) {
      metadataURI = encodeMetadataUri({ name, ...extras, createdAt: new Date().toISOString() });
    }
  }

  const token = contracts.realEstateToken(signer);
  const receipt = await sendAndWait(
    () => token.createProperty(name, location, metadataURI, supply, holder),
    options.onSubmitted,
  );
  const event = findEvent(receipt, token, 'PropertyCreated');
  const propertyId = event ? event.args.propertyId.toString() : String(await propertyCount());
  try {
    return await buildProperty(propertyId, await loadActiveListings());
  } catch (error) {
    throw toWeb3Error(error);
  }
}

/** Admin : met en vente des parts d'un bien (approbation puis annonce). */
async function publishProperty(propertyId, input = {}, options = {}) {
  const id = parseId(propertyId, 'identifiant du bien');
  const quantity = parsePositiveInteger(input.quantity, 'quantité de parts');
  const priceWei = parsePriceWei(input.pricePerShareEth);
  await approveAndList({ propertyId: id, quantity, priceWei }, options);
  try {
    return await buildProperty(id, await loadActiveListings());
  } catch (error) {
    throw toWeb3Error(error);
  }
}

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
  // Regroupement admin
  admin: {
    getProperties: getAdminProperties,
    createProperty,
    publishProperty,
  },
};

export default propertyService;