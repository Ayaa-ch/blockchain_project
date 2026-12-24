/**
 * SERVICE RÉEL — incomeService (RentalIncomeDistributor + token de paiement, Ethers v6)
 *
 * Utilisé quand VITE_USE_MOCKS=false. Même façade que __mocks__/incomeService.js.
 * Montants : chaînes d'unités minimales (uint256) ; jamais de décimaux JavaScript.
 *
 *   getClaimableIncome        → getTotalPendingDividends(propertyId, investor)
 *   getDistributionHistory    → getPropertyDistributions + getDistribution (+ hasClaimed,
 *                               getPendingDividend, événements DividendClaimed / RentalIncomeDeposited)
 *   claimIncome               → claimDividend(propertyId, distributionId), UNE transaction par distribution
 *   approvePaymentToken       → MockERC20.approve(distributor, amount)           [admin, étape 1]
 *   depositRentalIncome       → depositRentalIncome(propertyId, amount)          [admin, étape 2]
 *   getAllDistributions       → distributionCount + getDistribution(1..n)        [admin]
 */

import env from '../config/env.js';
import { formatTokenAmount } from '../lib/format.js';
import { ERROR_CODES, Web3Error } from './errors.js';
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

const PAYMENT_DECIMALS = env.paymentTokenDecimals;
const PAYMENT_SYMBOL = env.paymentTokenSymbol;

const toIso = (seconds) => new Date(Number(seconds) * 1000).toISOString();

/** Exécute une lecture facultative (événements) sans jamais faire échouer l'écran. */
async function safely(promise, fallback) {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

/** Distribution contractuelle → objet de la façade (champs « investisseur » par défaut). */
function toDistribution(distributionId, d, extra = {}) {
  return {
    distributionId: String(distributionId),
    propertyId: d.propertyId.toString(),
    totalAmount: d.totalAmount.toString(),
    totalEligible: Number(d.totalEligible),
    snapshotBlock: Number(d.snapshotBlock),
    timestamp: toIso(d.timestamp),
    totalClaimed: d.totalClaimed.toString(),
    myPending: '0',
    hasClaimed: false,
    myClaimed: '0',
    claimedAt: null,
    claimTxHash: null,
    txHash: extra.txHash,
    ...extra,
  };
}

/** Hash du dépôt de chaque distribution, indexé par distributionId. */
async function loadDepositHashes(distributor, propertyId) {
  const events = await safely(
    distributor.queryFilter(
      distributor.filters.RentalIncomeDeposited(null, propertyId ?? null),
      env.deploymentBlock,
      'latest',
    ),
    [],
  );
  const hashes = new Map();
  events.forEach((event) => hashes.set(event.args.distributionId.toString(), event.transactionHash));
  return hashes;
}

async function getClaimableIncome(propertyId, account) {
  const id = parseId(propertyId, 'identifiant du bien');
  const investor = requireAccount(account, 'adresse du portefeuille');
  try {
    const total = await contracts.distributor().getTotalPendingDividends(id, investor);
    return {
      claimableRaw: total.toString(),
      claimableFormatted: formatTokenAmount(total.toString(), PAYMENT_DECIMALS, {
        maximumFractionDigits: 2,
      }),
    };
  } catch (error) {
    throw toWeb3Error(error);
  }
}

async function getDistributionHistory(propertyId, account) {
  const id = parseId(propertyId, 'identifiant du bien');
  const investor = account ? requireAccount(account, 'adresse du portefeuille') : null;
  try {
    const distributor = contracts.distributor();
    const ids = await distributor.getPropertyDistributions(id);

    const [distributions, depositHashes, claimEvents] = await Promise.all([
      Promise.all(ids.map((distributionId) => distributor.getDistribution(distributionId))),
      loadDepositHashes(distributor, id),
      investor
        ? safely(
            distributor.queryFilter(
              distributor.filters.DividendClaimed(null, id, investor),
              env.deploymentBlock,
              'latest',
            ),
            [],
          )
        : Promise.resolve([]),
    ]);

    // Données propres à l'investisseur : hasClaimed, getPendingDividend, événement de claim.
    const claimsById = new Map();
    claimEvents.forEach((event) => claimsById.set(event.args.distributionId.toString(), event));
    const provider = getReadProvider();

    const views = await Promise.all(
      distributions.map(async (d, index) => {
        const distributionId = ids[index].toString();
        const base = { txHash: depositHashes.get(distributionId) };
        if (!investor) return toDistribution(distributionId, d, base);

        const [claimed, pending] = await Promise.all([
          distributor.hasClaimed(ids[index], investor),
          distributor.getPendingDividend(id, ids[index], investor),
        ]);
        const claimEvent = claimsById.get(distributionId);
        let claimedAt = null;
        if (claimed && claimEvent) {
          const block = await safely(provider.getBlock(claimEvent.blockNumber), null);
          claimedAt = block ? toIso(block.timestamp) : null;
        }
        return toDistribution(distributionId, d, {
          ...base,
          myPending: claimed ? '0' : pending.toString(),
          hasClaimed: Boolean(claimed),
          myClaimed: claimed ? claimEvent?.args.amount.toString() ?? '0' : '0',
          claimedAt,
          claimTxHash: claimed ? claimEvent?.transactionHash ?? null : null,
        });
      }),
    );
    return views.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  } catch (error) {
    throw toWeb3Error(error);
  }
}

/**
 * Réclame tous les dividendes en attente d'un bien : une transaction PAR distribution.
 * En cas d'échec en cours de route : error.partial = { claimedRaw, txHashes, done, total }.
 */
async function claimIncome(propertyId, options = {}) {
  const { onProgress, onSubmitted } = options;
  const id = parseId(propertyId, 'identifiant du bien');
  const signer = await getSigner(); // wallet installé, connecté, bon réseau
  const investor = await signer.getAddress();
  const distributor = contracts.distributor(signer);

  let pending;
  try {
    const ids = await distributor.getPropertyDistributions(id);
    const amounts = await Promise.all(ids.map((d) => distributor.getPendingDividend(id, d, investor)));
    pending = ids.map((distributionId, i) => ({ distributionId, amount: amounts[i] })).filter((p) => p.amount > 0n);
  } catch (error) {
    throw toWeb3Error(error);
  }
  if (pending.length === 0) throw new Web3Error(ERROR_CODES.NOTHING_TO_CLAIM);

  const total = pending.length;
  const txHashes = [];
  let claimedRaw = 0n;
  onProgress?.({ done: 0, total });

  for (let index = 0; index < total; index += 1) {
    const { distributionId, amount } = pending[index];
    try {
      const receipt = await sendAndWait(
        () => distributor.claimDividend(id, distributionId),
        (hash) => {
          txHashes.push(hash);
          onSubmitted?.(hash);
        },
      );
      if (!txHashes.includes(receipt.hash)) txHashes.push(receipt.hash);
      claimedRaw += amount;
      onProgress?.({ done: index + 1, total });
    } catch (caught) {
      const error = toWeb3Error(caught);
      error.partial = { claimedRaw: claimedRaw.toString(), txHashes: [...txHashes], done: index, total };
      throw error;
    }
  }
  return { claimedRaw: claimedRaw.toString(), txHashes };
}

/** Étape 1 (admin) : autorise le distributeur à prélever `amount` du token de paiement. */
async function approvePaymentToken(amount, options = {}) {
  const raw = parsePositiveInteger(amount, 'montant');
  const signer = await getSigner();
  const spender = addresses.distributor();
  const receipt = await sendAndWait(
    () => contracts.paymentToken(signer).approve(spender, raw),
    options.onSubmitted,
  );
  return { txHash: receipt.hash };
}

/** Étape 2 (admin) : dépose les revenus et crée une distribution. */
async function depositRentalIncome(propertyId, amount, options = {}) {
  const id = parseId(propertyId, 'identifiant du bien');
  const raw = parsePositiveInteger(amount, 'montant');
  const signer = await getSigner();
  const depositor = await signer.getAddress();
  const token = contracts.paymentToken(signer);
  const distributor = contracts.distributor(signer);

  try {
    const [balance, allowance] = await Promise.all([
      token.balanceOf(depositor),
      token.allowance(depositor, addresses.distributor()),
    ]);
    if (allowance < raw) {
      throw new Web3Error(
        ERROR_CODES.TX_REVERTED,
        "Autorisation insuffisante : autorisez d'abord le montant à déposer (étape 1).",
      );
    }
    if (balance < raw) {
      throw new Web3Error(
        ERROR_CODES.INSUFFICIENT_FUNDS,
        `Solde insuffisant sur le compte déposant : le dépôt de ${formatTokenAmount(
          raw.toString(),
          PAYMENT_DECIMALS,
        )} ${PAYMENT_SYMBOL} ne peut pas être couvert.`,
      );
    }
  } catch (error) {
    throw toWeb3Error(error);
  }

  const receipt = await sendAndWait(() => distributor.depositRentalIncome(id, raw), options.onSubmitted);
  const event = findEvent(receipt, distributor, 'RentalIncomeDeposited');
  return { distributionId: event ? event.args.distributionId.toString() : '', txHash: receipt.hash };
}

/** Extension admin : toutes les distributions, de la plus récente à la plus ancienne. */
async function getAllDistributions() {
  try {
    const distributor = contracts.distributor();
    const count = Number(await distributor.distributionCount());
    const ids = Array.from({ length: count }, (_, i) => i + 1);
    const [distributions, depositHashes] = await Promise.all([
      Promise.all(ids.map((id) => distributor.getDistribution(id))),
      loadDepositHashes(distributor, null),
    ]);
    return distributions
      .map((d, index) =>
        toDistribution(ids[index], d, { txHash: depositHashes.get(String(ids[index])) }),
      )
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  } catch (error) {
    throw toWeb3Error(error);
  }
}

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
};

export default incomeService;
