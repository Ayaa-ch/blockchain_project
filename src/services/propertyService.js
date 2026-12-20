/**
 * SERVICE RÉEL — propertyService (SQUELETTE À IMPLÉMENTER)
 *
 * Utilisé quand VITE_USE_MOCKS=false. Chaque méthode lève CONTRACT_UNAVAILABLE
 * tant qu'elle n'est pas branchée sur RealEstateToken + Marketplace (Ethers v6,
 * importé uniquement dans src/services).
 *
 * Adresses : VITE_REAL_ESTATE_TOKEN_ADDRESS, VITE_MARKETPLACE_ADDRESS.
 *
 * Correspondance façade → contrats vérifiés :
 *   getListedProperties()               → getPropertyCount() + getProperty(i), puis
 *                                         getActiveListingIds()/getListing(id) : garder les
 *                                         biens ayant au moins une annonce active
 *   getProperty(propertyId)             → RealEstateToken.getProperty(id)
 *                                         → { propertyId, name, location, metadataURI, exists }
 *   getAvailableTokens(propertyId)      → somme des quantities des annonces actives du bien
 *   getListings(propertyId)             → getActiveListingIds() puis getListing(id), filtrer par
 *                                         propertyId → { listingId, seller, propertyId,
 *                                         quantity, pricePerShare, active }
 *   buyTokens(propertyId, amount, opts) → choisir l'annonce active la moins chère du bien, puis
 *                                         Marketplace.buyShares(listingId, amount)
 *                                         avec value = pricePerShare × amount (montant EXACT)
 *   sellShares({propertyId, quantity, pricePerShareEth}, {onStep})
 *                                       → étape 1 : RealEstateToken.setApprovalForAll(marketplace, true)
 *                                         étape 2 : Marketplace.createListing(propertyId, quantity, priceWei)
 *   cancelListing(listingId)            → Marketplace.cancelListing(listingId)
 *   getTokenBalance(propertyId, account)→ RealEstateToken.balanceOf(account, propertyId)
 *   getPortfolio(account)               → pour chaque bien : balanceOf(account, propertyId)
 *   getAdminProperties()                → getPropertyCount() + getProperty(i)  [extension admin]
 *   createProperty(input)               → RealEstateToken.createProperty(name, location, metadataURI,
 *                                         initialSupply, initialHolder) (onlyOwner, retourne propertyId)
 *   publishProperty(propertyId, input, {onStep})
 *                                       → setApprovalForAll puis createListing  [admin, 2 étapes]
 *
 * Rappels :
 *   - les prix de parts sont en ETH (18 décimales), les revenus en MRI ;
 *   - balanceOf est dans l'ordre ERC-1155 : (account, id) ;
 *   - `amount` de buyTokens est un nombre entier de parts ;
 *   - appeler onSubmitted(txHash) dès l'envoi, puis attendre le receipt ;
 *   - onStep({ step: 1|2, status }) pour les parcours en deux signatures.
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
