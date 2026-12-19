/**
 * Erreurs normalisées de la couche services.
 * Les composants n'utilisent que `getErrorMessage(error)` (ou `error.message` via Web3Error)
 * pour afficher un message français clair.
 */

/** @typedef {'WALLET_NOT_INSTALLED'|'WALLET_NOT_CONNECTED'|'USER_REJECTED'|'WRONG_NETWORK'|'INSUFFICIENT_FUNDS'|'TOKENS_UNAVAILABLE'|'INVALID_INPUT'|'UNAUTHORIZED'|'NOTHING_TO_CLAIM'|'TX_REVERTED'|'RPC_ERROR'|'CONTRACT_UNAVAILABLE'|'INCORRECT_PAYMENT'|'LISTING_INACTIVE'|'SELLER_BALANCE_TOO_LOW'|'CONTRACT_PAUSED'|'ALREADY_CLAIMED'|'UNKNOWN'} ErrorCode */

/** @type {Readonly<Record<string, ErrorCode>>} */
export const ERROR_CODES = Object.freeze({
  WALLET_NOT_INSTALLED: 'WALLET_NOT_INSTALLED',
  WALLET_NOT_CONNECTED: 'WALLET_NOT_CONNECTED',
  USER_REJECTED: 'USER_REJECTED',
  WRONG_NETWORK: 'WRONG_NETWORK',
  INSUFFICIENT_FUNDS: 'INSUFFICIENT_FUNDS',
  TOKENS_UNAVAILABLE: 'TOKENS_UNAVAILABLE',
  INVALID_INPUT: 'INVALID_INPUT',
  UNAUTHORIZED: 'UNAUTHORIZED',
  NOTHING_TO_CLAIM: 'NOTHING_TO_CLAIM',
  TX_REVERTED: 'TX_REVERTED',
  RPC_ERROR: 'RPC_ERROR',
  CONTRACT_UNAVAILABLE: 'CONTRACT_UNAVAILABLE',
  INCORRECT_PAYMENT: 'INCORRECT_PAYMENT',
  LISTING_INACTIVE: 'LISTING_INACTIVE',
  SELLER_BALANCE_TOO_LOW: 'SELLER_BALANCE_TOO_LOW',
  CONTRACT_PAUSED: 'CONTRACT_PAUSED',
  ALREADY_CLAIMED: 'ALREADY_CLAIMED',
  UNKNOWN: 'UNKNOWN',
});

/** Messages français par défaut, un par code d'erreur. */
export const ERROR_MESSAGES = Object.freeze({
  WALLET_NOT_INSTALLED:
    'Aucun wallet détecté. Installez MetaMask pour investir et gérer vos parts.',
  WALLET_NOT_CONNECTED:
    "Votre wallet n'est pas connecté. Connectez-le pour poursuivre cette action.",
  USER_REJECTED: 'Vous avez annulé la demande dans votre wallet. Aucun montant n’a été débité.',
  WRONG_NETWORK:
    "Vous n'êtes pas sur le bon réseau. Basculez sur le réseau attendu pour continuer.",
  INSUFFICIENT_FUNDS: 'Votre solde est insuffisant pour effectuer cette opération.',
  TOKENS_UNAVAILABLE: "Le nombre de parts demandé n'est plus disponible pour ce bien.",
  INVALID_INPUT: 'Les informations saisies sont invalides. Vérifiez votre saisie puis réessayez.',
  UNAUTHORIZED: "Vous n'avez pas les autorisations nécessaires pour effectuer cette action.",
  NOTHING_TO_CLAIM: 'Aucun revenu à réclamer pour le moment.',
  TX_REVERTED:
    "La transaction a échoué sur la blockchain. Aucun montant n'a été débité de votre wallet.",
  RPC_ERROR: 'Impossible de communiquer avec le réseau. Vérifiez votre connexion et réessayez.',
  CONTRACT_UNAVAILABLE: 'Le service est momentanément indisponible. Réessayez dans quelques instants.',
  INCORRECT_PAYMENT:
    "Le montant envoyé ne correspond pas exactement au prix des parts. Aucun montant n'a été débité.",
  LISTING_INACTIVE: "Cette annonce n'est plus active. Choisissez une autre annonce.",
  SELLER_BALANCE_TOO_LOW: 'Vous ne détenez pas assez de parts pour réaliser cette opération.',
  CONTRACT_PAUSED:
    "Les opérations sont temporairement suspendues par l'administrateur du contrat. Réessayez plus tard.",
  ALREADY_CLAIMED: 'Ces revenus ont déjà été réclamés.',
  UNKNOWN: 'Une erreur inattendue est survenue. Réessayez dans quelques instants.',
});

/**
 * Erreur applicative normalisée.
 * @extends Error
 */
export class Web3Error extends Error {
  /**
   * @param {ErrorCode|string} code
   * @param {string} [message] Message français personnalisé (sinon message par défaut du code).
   * @param {{cause?: unknown, details?: unknown}} [options]
   */
  constructor(code, message, options = {}) {
    const safeCode = Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, code)
      ? code
      : ERROR_CODES.UNKNOWN;
    super(message || ERROR_MESSAGES[safeCode]);
    this.name = 'Web3Error';
    /** @type {ErrorCode} */
    this.code = safeCode;
    if (options.cause !== undefined) this.cause = options.cause;
    if (options.details !== undefined) this.details = options.details;
    if (Error.captureStackTrace) Error.captureStackTrace(this, Web3Error);
  }
}

/**
 * Retourne un message français lisible pour n'importe quelle erreur.
 * @param {unknown} error
 * @returns {string}
 */
export function getErrorMessage(error) {
  if (!error) return ERROR_MESSAGES.UNKNOWN;
  if (error instanceof Web3Error) {
    return error.message || ERROR_MESSAGES[error.code] || ERROR_MESSAGES.UNKNOWN;
  }
  if (typeof error === 'object' && error !== null) {
    const code = /** @type {{code?: string, message?: string}} */ (error).code;
    if (typeof code === 'string' && Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, code)) {
      const message = /** @type {{message?: string}} */ (error).message;
      return message || ERROR_MESSAGES[code];
    }
    const message = /** @type {{message?: string}} */ (error).message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  if (typeof error === 'string' && error.trim()) return error;
  return ERROR_MESSAGES.UNKNOWN;
}

/** Indique si l'erreur correspond au code fourni. */
export function isWeb3Error(error, code) {
  return Boolean(error) && typeof error === 'object' && /** @type {{code?: string}} */ (error).code === code;
}

/** Transforme n'importe quelle erreur en Web3Error. */
export function normalizeWeb3Error(error) {
  if (error instanceof Web3Error) return error;
  if (error && typeof error === 'object') {
    const code = /** @type {{code?: string}} */ (error).code;
    if (typeof code === 'string' && Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, code)) {
      const message = /** @type {{message?: string}} */ (error).message;
      return new Web3Error(code, message, { cause: error });
    }
  }
  return new Web3Error(ERROR_CODES.UNKNOWN, getErrorMessage(error), { cause: error });
}
