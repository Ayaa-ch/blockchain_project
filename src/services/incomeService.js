/**
 * SERVICE RÉEL — incomeService (SQUELETTE À IMPLÉMENTER)
 *
 * Utilisé quand VITE_USE_MOCKS=false. Chaque méthode lève CONTRACT_UNAVAILABLE
 * tant qu'elle n'est pas branchée sur RentalIncomeDistributor (Ethers v6, importé
 * uniquement dans src/services).
 *
 * Adresses : VITE_DISTRIBUTOR_ADDRESS, VITE_PAYMENT_TOKEN_ADDRESS.
 *
 * Correspondance façade → contrats vérifiés :
 *   getClaimableIncome(propertyId, account)
 *       → getTotalPendingDividends(propertyId, investor)
 *   getDistributionHistory(propertyId, account?)
 *       → getPropertyDistributions(propertyId) puis getDistribution(distributionId),
 *         hasClaimed(distributionId, investor) et
 *         getPendingDividend(propertyId, distributionId, investor)
 *       → Distribution = { propertyId, totalAmount, totalEligible, snapshotBlock,
 *                           timestamp, totalClaimed }
 *       → champs d'affichage optionnels déduits des événements : myClaimed, claimedAt,
 *         claimTxHash (DividendClaimed), txHash (RentalIncomeDeposited)
 *   claimIncome(propertyId, {onProgress, onSubmitted})
 *       → claimDividend(propertyId, distributionId) : UNE transaction par distribution
 *         dont le dividende en attente > 0, puis onProgress({ done, total })
 *       → en cas d'échec en cours de route : error.partial = { claimedRaw, txHashes, done, total }
 *   approvePaymentToken(amount, {onSubmitted})    [admin, étape 1]
 *       → MockERC20.approve(distributorAddress, amount), attendre le receipt
 *   depositRentalIncome(propertyId, amount, {onSubmitted}) [admin, étape 2]
 *       → depositRentalIncome(propertyId, amount) (DEPOSITOR_ROLE, whenNotPaused)
 *         → distributionId (événement RentalIncomeDeposited)
 *   getAllDistributions()  [extension admin]
 *       → distributionCount() + getDistribution(id), ou indexation des événements
 *
 * Rappels : claimDividend et depositRentalIncome sont bloqués si le distributeur
 * est en pause (paused()). Le token de revenus est MockERC20 (symbole MRI, 18 décimales).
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
