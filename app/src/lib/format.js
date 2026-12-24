/**
 * Utilitaires de formatage et de manipulation des montants.
 *
 * IMPORTANT : tous les montants `uint256` circulent sous forme de chaînes de caractères
 * en unité minimale (ex. "250000000000000000000" = 250 rUSD avec 18 décimales).
 * Aucune dépendance à ethers ou BigNumber : les calculs utilisent `BigInt`.
 */

import env from '../config/env.js';

const NARROW_NBSP = '\u202F';
const GROUP_SEPARATOR = NARROW_NBSP;

const isNegativeRaw = (raw) => typeof raw === 'string' && raw.trim().startsWith('-');

/** Nettoie une chaîne censée représenter un entier non signé en base 10. */
function sanitizeUnsignedInteger(raw, label = 'valeur') {
  if (typeof raw === 'bigint') {
    if (raw < 0n) throw new Error(`${label} négative interdite`);
    return raw.toString();
  }
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0 || !Number.isInteger(raw)) {
      throw new Error(`${label} invalide`);
    }
    return String(raw);
  }
  const text = String(raw ?? '').trim();
  if (!/^\d+$/.test(text)) throw new Error(`${label} invalide`);
  return text;
}

/**
 * Formate un montant brut (unité minimale) en chaîne lisible à la française.
 *
 * @param {string|number|bigint} raw Montant en unité minimale (ex. "590769230769230769230").
 * @param {number} [decimals=18] Nombre de décimales du token.
 * @param {{maximumFractionDigits?: number, minimumFractionDigits?: number, useGrouping?: boolean}} [options]
 * @returns {string} Exemple : "590,77" ou "25 000".
 */
export function formatTokenAmount(raw, decimals = 18, options = {}) {
  const {
    maximumFractionDigits = 2,
    minimumFractionDigits = 0,
    useGrouping = true,
  } = options;

  if (raw === null || raw === undefined || raw === '') return '0';

  const decimalsCount = Math.max(0, Math.min(36, Number(decimals) || 0));
  const maxFraction = Math.max(0, Math.min(decimalsCount, Number(maximumFractionDigits)));
  const minFraction = Math.max(0, Math.min(maxFraction, Number(minimumFractionDigits)));

  const text = String(raw).trim();
  const negative = text.startsWith('-');
  const digits = negative ? text.slice(1) : text;
  if (!/^\d+$/.test(digits)) return '0';

  let units = BigInt(digits);
  // On arrondit (demi-entier supérieur) à `maxFraction` décimales.
  if (decimalsCount > maxFraction) {
    const drop = BigInt(decimalsCount - maxFraction);
    const factor = 10n ** drop;
    units = (units + factor / 2n) / factor;
  }

  const displayDecimals = decimalsCount > maxFraction ? maxFraction : decimalsCount;
  const scale = 10n ** BigInt(displayDecimals);
  const integerPart = units / scale;
  let fractionPart = displayDecimals > 0 ? (units % scale).toString().padStart(displayDecimals, '0') : '';

  // Suppression des zéros non significatifs, sans descendre sous le minimum demandé.
  if (fractionPart.length > minFraction) {
    fractionPart = fractionPart.replace(/0+$/, '');
    if (fractionPart.length < minFraction) fractionPart = fractionPart.padEnd(minFraction, '0');
  }

  let integerText = integerPart.toString();
  if (useGrouping) {
    integerText = integerText.replace(/\B(?=(\d{3})+(?!\d))/g, GROUP_SEPARATOR);
  }

  const isZero = units === 0n;
  const sign = negative && !isZero ? '-' : '';
  const fractionText = fractionPart.length > 0 ? `,${fractionPart}` : '';
  return `${sign}${integerText}${fractionText}`;
}

/**
 * Formate un montant brut avec son symbole (ex. « 1 250,50 rUSD »).
 *
 * @param {string|number|bigint} raw
 * @param {{symbol?: string, decimals?: number, maximumFractionDigits?: number, minimumFractionDigits?: number}} [options]
 * @returns {string}
 */
export function formatCurrency(raw, options = {}) {
  const {
    symbol = env.paymentTokenSymbol,
    decimals = env.paymentTokenDecimals,
    maximumFractionDigits = 2,
    minimumFractionDigits = 0,
  } = options;
  return `${formatTokenAmount(raw, decimals, { maximumFractionDigits, minimumFractionDigits })}${NARROW_NBSP}${symbol}`;
}

/** Décimales du prix des parts (ETH, 18 décimales). */
export const ETH_DECIMALS = 18;
/** Symbole du prix des parts. */
export const ETH_SYMBOL = 'ETH';

/**
 * Formate un prix de part exprimé en wei (18 décimales) avec 4 chiffres significatifs.
 * @param {string|number|bigint} raw
 * @param {{maximumSignificantDigits?: number, symbol?: string}} [options]
 * @returns {string} Exemple : « 0,5 ETH » ou « 0,05234 ETH ».
 */
export function formatEthAmount(raw, options = {}) {
  const { maximumSignificantDigits = 4, symbol = ETH_SYMBOL } = options;
  const value = rawToNumber(raw, ETH_DECIMALS);
  const text = new Intl.NumberFormat('fr-FR', {
    maximumSignificantDigits,
  }).format(value);
  return `${text}${NARROW_NBSP}${symbol}`;
}

/** Parse une saisie en ETH (« 0,5 ») vers un montant wei. */
export function parseEthAmount(input) {
  return parseTokenAmount(input, ETH_DECIMALS);
}

/**
 * Convertit une saisie utilisateur (« 1 250,50 ») en montant brut (unité minimale).
 *
 * @param {string|number} input
 * @param {number} [decimals=18]
 * @returns {string} Montant brut en unité minimale.
 * @throws {Error} Si la saisie n'est pas un nombre positif valide.
 */
export function parseTokenAmount(input, decimals = 18) {
  if (input === null || input === undefined) throw new Error('Montant invalide');
  const cleaned = String(input)
    .replace(/[\s\u00A0\u202F]/g, '')
    .replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(cleaned)) throw new Error('Montant invalide');
  const decimalsCount = Math.max(0, Math.min(36, Number(decimals) || 0));
  const [rawInteger, rawFraction = ''] = cleaned.split('.');
  const integerPart = rawInteger.replace(/^0+(?=\d)/, '') || '0';
  const fractionPart = rawFraction.slice(0, decimalsCount).padEnd(decimalsCount, '0');
  const result = BigInt(integerPart + fractionPart);
  if (result <= 0n) throw new Error('Le montant doit être supérieur à zéro');
  return result.toString();
}

/** Indique si une saisie utilisateur ressemble à un montant valide (sans lever d'exception). */
export function isValidAmountInput(input) {
  try {
    if (input === '' || input === null || input === undefined) return false;
    parseTokenAmount(input, 18);
    return true;
  } catch {
    return false;
  }
}

/**
 * Convertit un montant brut en nombre JS — réservé à l'affichage graphique (recharts).
 * @param {string|number|bigint} raw
 * @param {number} [decimals=18]
 * @returns {number}
 */
export function rawToNumber(raw, decimals = 18) {
  if (raw === null || raw === undefined || raw === '') return 0;
  try {
    const text = String(raw).trim();
    const negative = text.startsWith('-');
    const digits = negative ? text.slice(1) : text;
    if (!/^\d+$/.test(digits)) return 0;
    const d = Math.max(0, Math.min(36, Number(decimals) || 0));
    const padded = digits.padStart(d + 1, '0');
    const integer = padded.slice(0, padded.length - d);
    const fraction = d > 0 ? padded.slice(padded.length - d) : '';
    const value = Number(fraction ? `${integer}.${fraction}` : integer);
    return negative ? -value : value;
  } catch {
    return 0;
  }
}

/**
 * Raccourcit une adresse ou un hash : `0x7A3f…B7f9`.
 * @param {string} address
 * @param {number} [start=6]
 * @param {number} [end=4]
 * @returns {string}
 */
export function shortenAddress(address, start = 6, end = 4) {
  if (!address || typeof address !== 'string') return '';
  const value = address.trim();
  if (value.length <= start + end + 1) return value;
  return `${value.slice(0, start)}…${value.slice(-end)}`;
}

/** Raccourcit un hash de transaction : `0x3f9a1c…e42b`. */
export function shortenHash(hash) {
  return shortenAddress(hash, 8, 6);
}

/** Formate un nombre en français (ex. 12 500). */
export function formatNumber(value, options = {}) {
  const { maximumFractionDigits = 0 } = options;
  if (!Number.isFinite(Number(value))) return '0';
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits }).format(Number(value));
}

/** Formate un pourcentage : 6.4 → « 6,4 % ». */
export function formatPercent(value, digits = 1) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '—';
  const text = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(numeric);
  return `${text}${NARROW_NBSP}%`;
}

/** Formate une date ISO en français : « 5 nov. 2026 » (ou avec l'heure). */
export function formatDate(input, { withTime = false } = {}) {
  if (!input) return '—';
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '—';
  const formatter = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
  return formatter.format(date).replace(':', 'h').replace('h ', 'h');
}

/** Formate une date courte : « 5 nov. ». */
export function formatShortDate(input) {
  if (!input) return '—';
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date);
}

/** Pluralise simplement un libellé : pluralize(3, 'part', 'parts') → « 3 parts ». */
export function pluralize(count, singular, plural) {
  const numeric = Number(count) || 0;
  return `${formatNumber(numeric)} ${Math.abs(numeric) > 1 ? plural : singular}`;
}

/** Pourcentage (0–100) d'un montant brut par rapport à un autre, borné à [0, 100]. */
export function ratioPercent(part, total) {
  try {
    const p = BigInt(part ?? '0');
    const t = BigInt(total ?? '0');
    if (t <= 0n) return 0;
    const scaled = Number((p * 10000n) / t) / 100;
    return Math.max(0, Math.min(100, scaled));
  } catch {
    return 0;
  }
}

/** Multiplie un prix unitaire brut par une quantité entière de parts. */
export function multiplyRaw(pricePerTokenRaw, quantity) {
  return (BigInt(pricePerTokenRaw ?? '0') * BigInt(Math.max(0, Math.trunc(Number(quantity) || 0)))).toString();
}

/** Additionne deux montants bruts. */
export function addRaw(a, b) {
  return (BigInt(a ?? '0') + BigInt(b ?? '0')).toString();
}
