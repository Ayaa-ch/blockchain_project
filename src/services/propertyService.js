/**
 * SERVICE RÉEL — propertyService (SQUELETTE À IMPLÉMENTER par le membre 4)
 *
 * Utilisé quand VITE_USE_MOCKS=false. Chaque méthode lève CONTRACT_UNAVAILABLE
 * tant qu'elle n'est pas branchée sur les contrats RealEstateToken + Marketplace.
 *
 * Adresses : VITE_REAL_ESTATE_TOKEN_ADDRESS, VITE_MARKETPLACE_ADDRESS.
 *
 * Table de correspondance (noms exacts dans CONTRACT_NAMES.property / marketplace) :
 *   getListedProperties()                        → getProperty(id) pour chaque bien ayant une annonce
 *   getProperty(propertyId)                      → getProperty(propertyId)
 *   getAvailableTokens(propertyId)               → somme des quantités des annonces actives
 *   getListings(propertyId)                      → getListings(propertyId)
 *   buyTokens(propertyId, amount, {onSubmitted}) → buyShares(listingId, quantity) { value: prix × quantité }
 *   sellShares({propertyId, quantity, pricePerShareEth}, {onStep})
 *                                                → setApprovalForAll(marketplace, true) puis createListing(...)
 *   cancelListing(listingId)                     → cancelListing(listingId)
 *   getTokenBalance(propertyId, account)         → getTokenBalance(propertyId, account)
 *   getPortfolio(account)                        → getPortfolio(account)
 *   getAdminProperties()                         → getAllProperties()   [extension admin]
 *   createProperty(input)                        → createProperty(name, location, metadataURI, totalSupply, initialHolder) [admin]
 *   publishProperty(propertyId, input, {onStep}) → setApprovalForAll puis createListing(...) [admin, 2 étapes]
 *
 * Rappels :
 *   - le prix des parts est en ETH (18 décimales), les revenus en MRI ;
 *   - tous les montants uint256 sont des chaînes en unité minimale ;
 *   - `amount` de buyTokens est un nombre entier de parts ;
 *   - appeler `onSubmitted(txHash)` dès que la transaction est signée/envoyée, puis attendre le receipt ;
 *   - `onStep({ step: 1|2, status })` pour les parcours en deux signatures.
 */

import { CONTRACT_NAMES } from './contractNames.js';
import { ERROR_CODES, Web3Error } from './errors.js';

const notImplemented = (contractFn) => {
  throw new Web3Error(
    ERROR_CODES.CONTRACT_UNAVAILABLE,
    `Le service réel propertyService n'est pas encore branché (contrat : ${contractFn}). Activez VITE_USE_MOCKS=true ou implémentez-le.`,
  );
};

export const propertyService = {
  async getListedProperties() {
    return notImplemented(CONTRACT_NAMES.marketplace.getListings);
  },

  async getProperty() {
    return notImplemented(CONTRACT_NAMES.property.getProperty);
  },

  async getAvailableTokens() {
    return notImplemented(CONTRACT_NAMES.marketplace.getListings);
  },

  async getListings() {
    return notImplemented(CONTRACT_NAMES.marketplace.getListings);
  },

  async buyTokens() {
    return notImplemented(CONTRACT_NAMES.marketplace.buyShares);
  },

  async sellShares() {
    return notImplemented(
      `${CONTRACT_NAMES.marketplace.setApprovalForAll} + ${CONTRACT_NAMES.marketplace.createListing}`,
    );
  },

  async cancelListing() {
    return notImplemented(CONTRACT_NAMES.marketplace.cancelListing);
  },

  async getTokenBalance() {
    return notImplemented(CONTRACT_NAMES.property.getTokenBalance);
  },

  async getPortfolio() {
    return notImplemented(CONTRACT_NAMES.property.getPortfolio);
  },

  // Extension admin (hors liste initiale de la façade) — à mapper vers getAllProperties() ou un indexeur.
  async getAdminProperties() {
    return notImplemented(CONTRACT_NAMES.property.getAllProperties);
  },

  async createProperty() {
    return notImplemented(CONTRACT_NAMES.property.createProperty);
  },

  async publishProperty() {
    return notImplemented(
      `${CONTRACT_NAMES.marketplace.setApprovalForAll} + ${CONTRACT_NAMES.marketplace.createListing}`,
    );
  },

  admin: {
    getProperties: async () => notImplemented(CONTRACT_NAMES.property.getAllProperties),
    createProperty: async () => notImplemented(CONTRACT_NAMES.property.createProperty),
    publishProperty: async () =>
      notImplemented(
        `${CONTRACT_NAMES.marketplace.setApprovalForAll} + ${CONTRACT_NAMES.marketplace.createListing}`,
      ),
  },
};

export default propertyService;
