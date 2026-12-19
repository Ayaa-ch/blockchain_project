/**
 * SERVICE RÉEL — propertyService (SQUELETTE À IMPLÉMENTER par le membre 4)
 *
 * Utilisé quand VITE_USE_MOCKS=false. Chaque méthode lève CONTRACT_UNAVAILABLE
 * tant qu'elle n'est pas branchée sur le contrat de biens.
 *
 * Table de correspondance (noms exacts dans CONTRACT_NAMES.property) :
 *   getListedProperties()                 → getListedProperties()
 *   getProperty(propertyId)               → getProperty(propertyId)
 *   getAvailableTokens(propertyId)        → getAvailableTokens(propertyId)
 *   buyTokens(propertyId, amount, {onSubmitted}) → buyTokens(propertyId, amount)
 *   getTokenBalance(propertyId, account)  → getTokenBalance(propertyId, account)
 *   getPortfolio(account)                 → getPortfolio(account)
 *   getAdminProperties()                  → getAllProperties()   [extension admin]
 *   createProperty(input)                 → createProperty(...)  [admin]
 *   publishProperty(propertyId)           → publishProperty(propertyId) [admin]
 *
 * Rappels :
 *   - tous les montants uint256 sont des chaînes en unité minimale ;
 *   - `amount` de buyTokens est un nombre entier de parts ;
 *   - appeler `onSubmitted(txHash)` dès que la transaction est signée/envoyée, puis attendre le receipt.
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
    return notImplemented(CONTRACT_NAMES.property.getListedProperties);
  },

  async getProperty() {
    return notImplemented(CONTRACT_NAMES.property.getProperty);
  },

  async getAvailableTokens() {
    return notImplemented(CONTRACT_NAMES.property.getAvailableTokens);
  },

  async buyTokens() {
    return notImplemented(CONTRACT_NAMES.property.buyTokens);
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
    return notImplemented(CONTRACT_NAMES.property.publishProperty);
  },

  admin: {
    getProperties: async () => notImplemented(CONTRACT_NAMES.property.getAllProperties),
    createProperty: async () => notImplemented(CONTRACT_NAMES.property.createProperty),
    publishProperty: async () => notImplemented(CONTRACT_NAMES.property.publishProperty),
  },
};

export default propertyService;
