/**
 * POINT D'ENTRÉE UNIQUE DE LA COUCHE SERVICES.
 *
 * Les composants et les pages importent EXCLUSIVEMENT depuis ce fichier :
 *   import { walletService, propertyService, incomeService, getErrorMessage } from '@/services';
 *
 * Le choix mock / réel se fait avec VITE_USE_MOCKS (true par défaut) :
 *   - true  → src/services/__mocks__/* (état en mémoire, délais simulés, scénarios)
 *   - false → src/services/{walletService,propertyService,incomeService}.js (implémentations réelles)
 *
 * Les noms exacts des fonctions de contrat sont isolés dans ./contractNames.js
 * et ne doivent jamais apparaître dans un composant ou une page.
 */

import env from '../config/env.js';
import { walletService as mockWalletService } from './__mocks__/walletService.js';
import { propertyService as mockPropertyService } from './__mocks__/propertyService.js';
import { incomeService as mockIncomeService } from './__mocks__/incomeService.js';
import * as mockRuntime from './__mocks__/mockRuntime.js';
import { walletService as realWalletService } from './walletService.js';
import { propertyService as realPropertyService } from './propertyService.js';
import { incomeService as realIncomeService } from './incomeService.js';

/** Indique si l'application tourne avec les mocks. */
export const isMockMode = env.useMocks;

/** Façade wallet (connexion, réseau, rôle admin, solde du token de paiement). */
export const walletService = isMockMode ? mockWalletService : realWalletService;

/** Façade biens (marketplace, achat de parts, portefeuille, admin). */
export const propertyService = isMockMode ? mockPropertyService : realPropertyService;

/** Façade revenus locatifs (revenus à réclamer, historique, réclamation, dépôts admin). */
export const incomeService = isMockMode ? mockIncomeService : realIncomeService;

/* -------------------------------------------------------------------------- */
/*  Outils de démonstration (mocks uniquement)                                */
/* -------------------------------------------------------------------------- */

/** Scénarios disponibles (clé → { label, description }). */
export const MOCK_SCENARIOS = mockRuntime.MOCK_SCENARIOS;

/**
 * Change le scénario des mocks : "default", "walletNotInstalled", "wrongNetwork",
 * "userRejects", "txFails", "emptyMarketplace", "slowNetwork".
 * Sans effet lorsque VITE_USE_MOCKS=false.
 * @param {string} name
 */
export function setMockScenario(name) {
  if (!isMockMode) return null;
  return mockRuntime.setMockScenario(name);
}

/** Scénario actif (ou null en mode réel). */
export function getMockScenario() {
  return isMockMode ? mockRuntime.getMockScenario() : null;
}

/** Réinitialise les données de démonstration (biens, soldes, portefeuille, distributions). */
export function resetMockData() {
  if (!isMockMode) return;
  mockRuntime.resetMockDb();
}

/* -------------------------------------------------------------------------- */
/*  Ré-exports utiles                                                         */
/* -------------------------------------------------------------------------- */

export {
  Web3Error,
  ERROR_CODES,
  ERROR_MESSAGES,
  getErrorMessage,
  isWeb3Error,
  normalizeWeb3Error,
} from './errors.js';

export {
  formatTokenAmount,
  formatCurrency,
  formatEthAmount,
  formatPercent,
  formatNumber,
  formatDate,
  formatShortDate,
  parseTokenAmount,
  parseEthAmount,
  rawToNumber,
  shortenAddress,
  shortenHash,
  ratioPercent,
  multiplyRaw,
  addRaw,
  pluralize,
  ETH_DECIMALS,
  ETH_SYMBOL,
} from '../lib/format.js';

/** Types JSDoc partagés (documentation uniquement) :
 * @typedef {object} Listing
 * @property {string} listingId
 * @property {string} seller - adresse du vendeur
 * @property {string} propertyId
 * @property {string} quantity - nombre de parts en vente (uint256)
 * @property {string} pricePerShareWei - prix en ETH (18 décimales)
 * @property {string} pricePerShareEth - prix ETH décimal lisible
 * @property {boolean} isMine - true si l'annonce appartient au wallet connecté
 *
 * @typedef {object} Property
 * @property {string} propertyId
 * @property {string} title - nom du bien (name du contrat)
 * @property {string} location
 * @property {string} metadataURI
 * @property {string} imageUrl
 * @property {string} [description]
 * @property {string} totalTokens - offre totale
 * @property {string} soldTokens - totalTokens - availableTokens
 * @property {string} availableTokens - somme des quantités des annonces actives
 * @property {string} pricePerToken - prix de l'annonce active la moins chère (wei ETH)
 * @property {'ETH'} priceCurrency
 * @property {Listing[]} listings - annonces actives triées par prix
 * @property {boolean} isPublished - au moins une annonce active
 * @property {number|null} [expectedYieldPercent] - affichage uniquement
 * @property {string} [propertyType]
 * @property {string[]} [gallery] - extension d'affichage : cover + 3 images de galerie
 *
 * @typedef {object} Distribution
 * @property {string} distributionId
 * @property {string} propertyId
 * @property {string} totalAmount - montant brut distribué
 * @property {number} totalEligible - parts éligibles au snapshot
 * @property {number} snapshotBlock
 * @property {string} timestamp - ISO 8601
 * @property {string} totalClaimed - montant brut déjà réclamé (tous investisseurs)
 * @property {string} myPending - montant brut en attente pour l'investisseur connecté
 * @property {boolean} hasClaimed
 * @property {string} [myClaimed] - extension : montant brut perçu par l'investisseur
 * @property {string|null} [claimedAt]
 * @property {string|null} [claimTxHash]
 * @property {string} [txHash] - extension admin : hash du dépôt
 */
