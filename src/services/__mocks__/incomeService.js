/**
 * MOCK — incomeService (contrat RentalIncomeDistributor, noms définis par le membre 2)
 *
 * Correspondance façade React → contrat (CONTRACT_NAMES.income) :
 *   getClaimableIncome      → getTotalPendingDividends(propertyId, investor)
 *   getDistributionHistory  → getPropertyDistributions(propertyId)
 *                             puis getDistribution(distributionId) pour chaque id
 *                             + hasClaimed(distributionId, investor)
 *                             + getPendingDividend(propertyId, distributionId, investor)
 *   claimIncome             → claimDividend(propertyId, distributionId)
 *                             UNE transaction par distribution dont le dividende en attente > 0
 *                             (onProgress({ done, total }) après chaque confirmation)
 *   approvePaymentToken     → approve(token)                         [admin — étape 1]
 *   depositRentalIncome     → depositRentalIncome(propertyId, amount) [admin — étape 2, non payable]
 *
 * Événements émis par le contrat (référence pour l'indexation) :
 *   RentalIncomeDeposited(distributionId, propertyId, depositor, amount, snapshotBlock, totalEligible)
 *   DividendClaimed(distributionId, propertyId, investor, amount)
 */

import { CONTRACT_NAMES } from '../contractNames.js';
import { ERROR_CODES, Web3Error } from '../errors.js';
import { formatTokenAmount } from '../../lib/format.js';
import {
  PAYMENT_TOKEN_DECIMALS,
  PAYMENT_TOKEN_SYMBOL,
  EXPECTED_NETWORK,
} from '../mockData.js';
import {
  getMockDb,
  getMockNetwork,
  getMockScenario,
  requireAddress,
  requireProperty,
  simulateDelay,
  startTransaction,
  toPublicDistribution,
  waitForMining,
  randomTxHash,
} from './mockRuntime.js';

const INCOME_FN = CONTRACT_NAMES.income;

/* -------------------------------------------------------------------------- */
/*  Fonctions « contrat » simulées (noms exacts du contrat)                   */
/* -------------------------------------------------------------------------- */

const contract = {
  /** @contract getPropertyDistributions */
  getPropertyDistributions(propertyId) {
    return getMockDb()
      .distributions.filter((distribution) => distribution.propertyId === String(propertyId))
      .map((distribution) => distribution.distributionId);
  },

  /** @contract getDistribution */
  getDistribution(distributionId) {
    return (
      getMockDb().distributions.find(
        (distribution) => distribution.distributionId === String(distributionId),
      ) ?? null
    );
  },

  /** @contract hasClaimed */
  hasClaimed(distributionId, investor) {
    const distribution = contract.getDistribution(distributionId);
    const claim = distribution?.claims?.[String(investor).toLowerCase()];
    return Boolean(claim?.claimed);
  },

  /** @contract getPendingDividend */
  getPendingDividend(propertyId, distributionId, investor) {
    const distribution = contract.getDistribution(distributionId);
    if (!distribution || distribution.propertyId !== String(propertyId)) return '0';
    const claim = distribution.claims?.[String(investor).toLowerCase()];
    if (!claim || claim.claimed) return '0';
    return claim.amount;
  },

  /** @contract getTotalPendingDividends */
  getTotalPendingDividends(propertyId, investor) {
    const ids = contract.getPropertyDistributions(propertyId);
    return ids.reduce(
      (total, distributionId) =>
        total + BigInt(contract.getPendingDividend(propertyId, distributionId, investor)),
      0n,
    );
  },
};

/* -------------------------------------------------------------------------- */
/*  Helpers internes                                                          */
/* -------------------------------------------------------------------------- */

function parseRawAmount(amount, label = 'montant') {
  const text = String(amount ?? '').trim();
  if (!/^\d+$/.test(text) || BigInt(text) <= 0n) {
    throw new Web3Error(
      ERROR_CODES.INVALID_INPUT,
      `Le ${label} doit être un entier positif exprimé en unité minimale.`,
    );
  }
  return BigInt(text);
}

function requireAdminAddress() {
  const db = getMockDb();
  if (!db.wallet.connected) throw new Web3Error(ERROR_CODES.WALLET_NOT_CONNECTED);
  const signer = db.wallet.address.toLowerCase();
  if (!db.admins.includes(signer)) throw new Web3Error(ERROR_CODES.UNAUTHORIZED);
  return signer;
}

function toDistributionView(distribution, investor) {
  if (!investor) return toPublicDistribution(distribution, null);
  // Séquence contrat : hasClaimed puis getPendingDividend
  const claimed = contract.hasClaimed(distribution.distributionId, investor);
  const pending = contract.getPendingDividend(
    distribution.propertyId,
    distribution.distributionId,
    investor,
  );
  const claim = distribution.claims?.[investor];
  return {
    ...toPublicDistribution(distribution, null),
    myPending: claimed ? '0' : pending,
    hasClaimed: claimed,
    myClaimed: claimed ? claim?.amount ?? '0' : '0',
    claimedAt: claimed ? claim?.claimedAt ?? null : null,
    claimTxHash: claimed ? claim?.claimTxHash ?? null : null,
  };
}

/* -------------------------------------------------------------------------- */
/*  Façade React                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Montant total des revenus en attente pour un bien et un investisseur.
 * @param {string} propertyId
 * @param {string} account
 * @returns {Promise<{claimableRaw: string, claimableFormatted: string}>}
 */
async function getClaimableIncome(propertyId, account) {
  await simulateDelay();
  const property = requireProperty(propertyId);
  const investor = requireAddress(account, 'adresse du portefeuille');
  const total = contract.getTotalPendingDividends(property.propertyId, investor);
  return {
    claimableRaw: total.toString(),
    claimableFormatted: formatTokenAmount(total.toString(), PAYMENT_TOKEN_DECIMALS, {
      maximumFractionDigits: 2,
    }),
  };
}

/**
 * Historique des distributions d'un bien.
 * Si `account` est fourni, `myPending`, `hasClaimed`, `myClaimed`, `claimedAt` et `claimTxHash`
 * sont renseignés pour cet investisseur.
 * @param {string} propertyId
 * @param {string} [account]
 * @returns {Promise<import('../index.js').Distribution[]>}
 */
async function getDistributionHistory(propertyId, account) {
  await simulateDelay();
  const property = requireProperty(propertyId);
  const investor = account ? requireAddress(account, 'adresse du portefeuille') : null;

  // 1) getPropertyDistributions(propertyId) → 2) getDistribution(id) pour chaque id
  const distributionIds = contract.getPropertyDistributions(property.propertyId);
  return distributionIds
    .map((distributionId) => contract.getDistribution(distributionId))
    .filter(Boolean)
    .map((distribution) => toDistributionView(distribution, investor))
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
}

/**
 * Réclame tous les dividendes en attente d'un bien : une transaction PAR distribution.
 *
 * @param {string} propertyId
 * @param {{onProgress?: (progress: {done: number, total: number}) => void, onSubmitted?: (txHash: string) => void}} [options]
 *   `onSubmitted` est une extension optionnelle (non contractuelle) permettant d'afficher le hash
 *   de chaque transaction pendant l'attente de confirmation.
 * @returns {Promise<{claimedRaw: string, txHashes: string[]}>}
 */
async function claimIncome(propertyId, options = {}) {
  const { onProgress, onSubmitted } = options;
  const db = getMockDb();

  if (getMockScenario() === 'walletNotInstalled') {
    throw new Web3Error(ERROR_CODES.WALLET_NOT_INSTALLED);
  }
  if (!db.wallet.connected) {
    throw new Web3Error(ERROR_CODES.WALLET_NOT_CONNECTED);
  }
  const investor = db.wallet.address.toLowerCase();
  const property = requireProperty(propertyId);

  // Distributions avec dividende en attente > 0 (contrat : getPendingDividend)
  const pendingIds = contract
    .getPropertyDistributions(property.propertyId)
    .filter(
      (distributionId) =>
        BigInt(contract.getPendingDividend(property.propertyId, distributionId, investor)) > 0n,
    );

  if (pendingIds.length === 0) {
    throw new Web3Error(ERROR_CODES.NOTHING_TO_CLAIM);
  }
  if (!getMockNetwork().isExpected) {
    throw new Web3Error(ERROR_CODES.WRONG_NETWORK);
  }

  const total = pendingIds.length;
  const txHashes = [];
  let claimedRaw = 0n;

  onProgress?.({ done: 0, total });

  for (let index = 0; index < total; index += 1) {
    const distributionId = pendingIds[index];
    const distribution = contract.getDistribution(distributionId);
    const claim = distribution?.claims?.[investor];
    if (!claim || claim.claimed) continue;

    // Signature de la transaction (scénario userRejects : l'utilisateur annule)
    await simulateDelay('wallet');
    if (getMockScenario() === 'userRejects') {
      const error = new Web3Error(ERROR_CODES.USER_REJECTED);
      error.partial = { claimedRaw: claimedRaw.toString(), txHashes: [...txHashes], done: index, total };
      throw error;
    }

    const txHash = randomTxHash();
    txHashes.push(txHash);
    onSubmitted?.(txHash);

    try {
      await waitForMining();
    } catch (error) {
      error.partial = { claimedRaw: claimedRaw.toString(), txHashes: [...txHashes], done: index, total };
      throw error;
    }

    // claimDividend(propertyId, distributionId) confirmé
    const amount = BigInt(claim.amount);
    claim.claimed = true;
    claim.claimedAt = new Date().toISOString();
    claim.claimTxHash = txHash;
    distribution.totalClaimed = (BigInt(distribution.totalClaimed) + amount).toString();
    claimedRaw += amount;

    onProgress?.({ done: index + 1, total });
  }

  return { claimedRaw: claimedRaw.toString(), txHashes };
}

/**
 * ÉTAPE 1 du dépôt admin : autorise le contrat à transférer `amount` (unité minimale) de token.
 * @param {string} amount montant brut (uint256 en chaîne)
 * @param {{onSubmitted?: (txHash: string) => void}} [options]
 * @returns {Promise<{txHash: string}>}
 */
async function approvePaymentToken(amount, options = {}) {
  const { onSubmitted } = options;
  const raw = parseRawAmount(amount);
  const signer = await startTransaction();

  const txHash = randomTxHash();
  onSubmitted?.(txHash);
  await waitForMining();

  const db = getMockDb();
  // approve(token) : l'allocation est fixée au montant autorisé
  db.allowances[signer] = raw.toString();
  return { txHash };
}

/**
 * ÉTAPE 2 du dépôt admin : dépose les revenus locatifs d'un bien (non payable, DEPOSITOR_ROLE).
 * Prérequis : l'allocation (étape 1) doit couvrir le montant.
 * @param {string} propertyId
 * @param {string} amount montant brut (uint256 en chaîne)
 * @param {{onSubmitted?: (txHash: string) => void}} [options]
 * @returns {Promise<{distributionId: string, txHash: string}>}
 */
async function depositRentalIncome(propertyId, amount, options = {}) {
  const { onSubmitted } = options;
  const raw = parseRawAmount(amount);
  const signer = await startTransaction();

  const db = getMockDb();
  requireAdminAddress();
  const property = requireProperty(propertyId);

  const eligible = BigInt(property.soldTokens);
  if (eligible <= 0n) {
    throw new Web3Error(
      ERROR_CODES.INVALID_INPUT,
      "Aucune part n'a encore été vendue pour ce bien : le dépôt de revenus est impossible.",
    );
  }

  const allowance = BigInt(db.allowances[signer] ?? '0');
  if (allowance < raw) {
    throw new Web3Error(
      ERROR_CODES.TX_REVERTED,
      "Autorisation insuffisante : autorisez d'abord le montant à déposer (étape 1).",
    );
  }
  const balance = BigInt(db.tokenBalances[signer] ?? '0');
  if (balance < raw) {
    throw new Web3Error(
      ERROR_CODES.INSUFFICIENT_FUNDS,
      `Solde insuffisant sur le compte déposant : le dépôt de ${formatTokenAmount(
        raw.toString(),
        PAYMENT_TOKEN_DECIMALS,
      )} ${PAYMENT_TOKEN_SYMBOL} ne peut pas être couvert.`,
    );
  }

  const txHash = randomTxHash();
  onSubmitted?.(txHash);
  await waitForMining();

  // Effets du dépôt (RentalIncomeDeposited(distributionId, propertyId, depositor, amount, snapshotBlock, totalEligible))
  db.allowances[signer] = (allowance - raw).toString();
  db.tokenBalances[signer] = (balance - raw).toString();

  const claims = {};
  Object.entries(db.holdings).forEach(([investor, positions]) => {
    const held = BigInt(positions?.[property.propertyId] ?? 0);
    if (held <= 0n) return;
    const share = (raw * held) / eligible;
    if (share <= 0n) return;
    claims[investor] = {
      amount: share.toString(),
      claimed: false,
      claimedAt: null,
      claimTxHash: null,
    };
  });

  const distributionId = String(db.nextDistributionId);
  db.nextDistributionId += 1;
  const snapshotBlock = db.currentBlock;
  db.currentBlock += 28 + Math.floor(Math.random() * 40);

  db.distributions.push({
    distributionId,
    propertyId: property.propertyId,
    totalAmount: raw.toString(),
    totalEligible: Number(eligible),
    snapshotBlock,
    timestamp: new Date().toISOString(),
    totalClaimed: '0',
    claims,
    txHash,
    depositor: db.wallet.address,
  });

  return { distributionId, txHash };
}

/**
 * Extension admin : toutes les distributions (publiées ou non), de la plus récente à la plus ancienne.
 * @returns {Promise<import('../index.js').Distribution[]>}
 */
async function getAllDistributions() {
  await simulateDelay();
  requireAdminAddress();
  const db = getMockDb();
  return [...db.distributions]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .map((distribution) => toPublicDistribution(distribution, null));
}

/* -------------------------------------------------------------------------- */
/*  Export                                                                    */
/* -------------------------------------------------------------------------- */

export const incomeService = {
  // Façade investisseur
  getClaimableIncome,
  getDistributionHistory,
  claimIncome,
  // Façade admin (deux étapes visibles)
  approvePaymentToken,
  depositRentalIncome,
  getAllDistributions,
  admin: {
    approvePaymentToken,
    depositRentalIncome,
    getAllDistributions,
  },
  /** Noms de contrat utilisés par ce service (documentation / débogage). */
  contractNames: INCOME_FN,
  contractEvents: CONTRACT_NAMES.events,
  expectedNetwork: EXPECTED_NETWORK,
};

export { setMockScenario, getMockScenario, MOCK_SCENARIOS } from './mockRuntime.js';
export default incomeService;
