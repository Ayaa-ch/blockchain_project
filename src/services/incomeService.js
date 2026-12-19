/**
 * SERVICE RÉEL — incomeService (SQUELETTE À IMPLÉMENTER par le membre 4)
 *
 * Utilisé quand VITE_USE_MOCKS=false. Chaque méthode lève CONTRACT_UNAVAILABLE
 * tant qu'elle n'est pas branchée sur RentalIncomeDistributor.
 *
 * Table de correspondance (noms exacts dans CONTRACT_NAMES.income) :
 *   getClaimableIncome(propertyId, account)
 *       → getTotalPendingDividends(propertyId, investor)
 *   getDistributionHistory(propertyId, account?)
 *       → getPropertyDistributions(propertyId) puis getDistribution(distributionId) pour chaque id,
 *         puis hasClaimed(distributionId, investor) et getPendingDividend(propertyId, distributionId, investor)
 *       → sans compte : renvoyer l'historique global (myPending = "0", hasClaimed = false)
 *       → champs optionnels utiles à l'UI : myClaimed, claimedAt, claimTxHash, txHash
 *         (déduits des événements DividendClaimed / RentalIncomeDeposited)
 *   claimIncome(propertyId, {onProgress, onSubmitted})
 *       → pour chaque distribution avec dividende en attente > 0 : claimDividend(propertyId, distributionId)
 *         (UNE transaction par distribution), puis onProgress({ done, total })
 *       → onSubmitted est une extension optionnelle : appeler onSubmitted(txHash) à chaque envoi
 *       → si une transaction échoue en cours de route, joindre `error.partial = { claimedRaw, txHashes, done, total }`
 *   approvePaymentToken(amount, {onSubmitted})   [admin, étape 1]
 *       → approve(token, distributor, amount) — attendre le receipt avant de résoudre
 *   depositRentalIncome(propertyId, amount, {onSubmitted}) [admin, étape 2, non payable, DEPOSITOR_ROLE]
 *       → depositRentalIncome(propertyId, amount) → { distributionId, txHash }
 *   getAllDistributions() [extension admin]
 *       → agréger les événements RentalIncomeDeposited (ou indexer les distributions)
 */

import { CONTRACT_NAMES } from './contractNames.js';
import { ERROR_CODES, Web3Error } from './errors.js';

const notImplemented = (contractFn) => {
  throw new Web3Error(
    ERROR_CODES.CONTRACT_UNAVAILABLE,
    `Le service réel incomeService n'est pas encore branché (contrat : ${contractFn}). Activez VITE_USE_MOCKS=true ou implémentez-le.`,
  );
};

export const incomeService = {
  async getClaimableIncome() {
    return notImplemented(CONTRACT_NAMES.income.getTotalPendingDividends);
  },

  async getDistributionHistory() {
    return notImplemented(CONTRACT_NAMES.income.getPropertyDistributions);
  },

  async claimIncome() {
    return notImplemented(CONTRACT_NAMES.income.claimDividend);
  },

  async approvePaymentToken() {
    return notImplemented(CONTRACT_NAMES.income.approve);
  },

  async depositRentalIncome() {
    return notImplemented(CONTRACT_NAMES.income.depositRentalIncome);
  },

  // Extension admin (hors liste initiale de la façade)
  async getAllDistributions() {
    return notImplemented(`${CONTRACT_NAMES.events.RentalIncomeDeposited} (indexation)`);
  },

  admin: {
    approvePaymentToken: async () => notImplemented(CONTRACT_NAMES.income.approve),
    depositRentalIncome: async () => notImplemented(CONTRACT_NAMES.income.depositRentalIncome),
    getAllDistributions: async () =>
      notImplemented(`${CONTRACT_NAMES.events.RentalIncomeDeposited} (indexation)`),
  },
};

export default incomeService;
