/**
 * Configuration publique de l'application, lue depuis les variables Vite (`import.meta.env`).
 * Toutes les valeurs ont un repli sûr pour que le projet démarre sans fichier `.env`.
 */

const toBoolean = (value, fallback = true) => {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value).trim().toLowerCase() === 'true';
};

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const trimTrailingSlash = (value) => String(value || '').replace(/\/+$/, '');

export const env = Object.freeze({
  useMocks: toBoolean(import.meta.env.VITE_USE_MOCKS, true),
  chainId: toNumber(import.meta.env.VITE_CHAIN_ID, 11155111),
  chainName: String(import.meta.env.VITE_CHAIN_NAME || 'Sepolia').trim(),
  explorerUrl: trimTrailingSlash(import.meta.env.VITE_EXPLORER_URL || 'https://sepolia.etherscan.io'),
  paymentTokenSymbol: String(import.meta.env.VITE_PAYMENT_TOKEN_SYMBOL || 'rUSD').trim(),
  paymentTokenDecimals: toNumber(import.meta.env.VITE_PAYMENT_TOKEN_DECIMALS, 18),
  appName: 'Valorim',
  appTagline: "L'immobilier fractionné, en toute confiance.",
  walletInstallUrl: 'https://metamask.io/download/',
});

/** Construit l'URL d'une transaction sur l'explorateur du réseau configuré. */
export function explorerTxUrl(hash) {
  if (!hash) return null;
  return `${env.explorerUrl}/tx/${hash}`;
}

/** Construit l'URL d'une adresse sur l'explorateur du réseau configuré. */
export function explorerAddressUrl(address) {
  if (!address) return null;
  return `${env.explorerUrl}/address/${address}`;
}

export default env;
