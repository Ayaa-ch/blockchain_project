/**
 * Données de démonstration des mocks (aucune blockchain, aucun wallet requis).
 *
 * - 6 biens publiés (villa, appartement, bureaux, local commercial, résidence étudiante, riad)
 * - un portefeuille de démonstration (compte investisseur + rôle admin pour la démo)
 * - un historique de distributions de loyers sur les 6 derniers mois
 * - des soldes en token de paiement (rUSD, 18 décimales)
 *
 * Tous les montants `uint256` sont des chaînes en unité minimale.
 * Le portefeuille de démonstration est aussi l'administrateur de la plateforme,
 * ce qui permet de tester la page /admin sans changer de compte.
 */

import env from '../config/env.js';

export const PAYMENT_TOKEN_DECIMALS = env.paymentTokenDecimals;
export const PAYMENT_TOKEN_SYMBOL = env.paymentTokenSymbol;
/** 1 token en unité minimale : 10^18 par défaut. */
export const UNIT = 10n ** BigInt(PAYMENT_TOKEN_DECIMALS);

/** Réseau attendu par la plateforme (issu de .env). */
export const EXPECTED_NETWORK = Object.freeze({
  chainId: env.chainId,
  name: env.chainName,
  explorerUrl: env.explorerUrl,
});

/** Compte de démonstration : investisseur ET administrateur (rôle DEPOSITOR_ROLE simulé). */
export const INVESTOR_ADDRESS = '0x7A3f9C2b5D14e8F6a1C0B9d4E2f6A8c3D1e5B7f9';
export const ADMIN_ADDRESS = INVESTOR_ADDRESS;

/** Autres investisseurs présents dans les distributions (pour un total réclamé réaliste). */
export const OTHER_INVESTORS = Object.freeze([
  '0x2B4d7E9a1C3f5A7b9D1e3F5a7C9b1D3e5F7a9C1b',
  '0x9C1e3A5b7D9f1B3d5F7a9C1e3B5d7F9a1C3e5B7d',
  '0x5E7a9C1b3D5f7A9c1E3b5D7f9A1c3E5b7D9f1A3c',
]);

/** Solde initial du compte de démonstration : 125 000 rUSD. */
export const INITIAL_INVESTOR_BALANCE_UNITS = 125_000;

/** Construit un montant brut (unité minimale) depuis un nombre entier d'unités. */
export const toRaw = (units) => (BigInt(Math.trunc(Number(units) || 0)) * UNIT).toString();

const lower = (address) => String(address || '').toLowerCase();

/** Génère un hash hexadécimal déterministe de 32 octets (pour les données de démo). */
function fakeHash(seed) {
  const hex = '0123456789abcdef';
  const text = String(seed);
  let h = 2166136261;
  let out = '';
  for (let i = 0; i < 64; i += 1) {
    h ^= text.charCodeAt(i % text.length) + i * 17;
    h = Math.imul(h, 16777619) >>> 0;
    out += hex[(h >>> ((i % 8) * 4)) & 15];
  }
  return `0x${out}`;
}

export { fakeHash };

function dateDaysAgo(days, hour = 10) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

function dateMonthsAgo(months, day = 5, hour = 10) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() - months, day, hour, 0, 0, 0).toISOString();
}

const IMG = '/images/properties';

/** Définition des 6 biens de démonstration. */
const PROPERTY_SEEDS = [
  {
    propertyId: '1',
    slug: 'villa-azur',
    title: 'Villa Azur',
    location: 'Saint-Jean-Cap-Ferrat, France',
    propertyType: 'Villa',
    description:
      "Nichée sur les hauteurs de Saint-Jean-Cap-Ferrat, cette villa contemporaine de 320 m² ouvre sur la Méditerranée depuis sa piscine à débordement et sa terrasse en pierre naturelle. Cinq chambres, un jardin méditerranéen de 1 800 m² et un accès privé à la mer composent un bien d'exception, loué à une clientèle internationale.",
    totalTokens: 1200,
    soldTokens: 1042,
    priceUnits: 500,
    expectedYieldPercent: 6.4,
    isPublished: true,
    createdAt: dateDaysAgo(75),
  },
  {
    propertyId: '2',
    slug: 'haussmann',
    title: 'Les Jardins Haussmann',
    location: 'Paris 7e, France',
    propertyType: 'Appartement',
    description:
      "Au cœur du 7e arrondissement, cet appartement de réception de 145 m² associe moulures d'époque, parquet en point de Hongrie et volumes baignés de lumière. Sa situation rare, entre le Bon Marché et les Invalides, assure une demande locative durable et un patrimoine solide.",
    totalTokens: 2000,
    soldTokens: 1510,
    priceUnits: 250,
    expectedYieldPercent: 4.9,
    isPublished: true,
    createdAt: dateDaysAgo(62),
  },
  {
    propertyId: '3',
    slug: 'horizon',
    title: 'Horizon Business Center',
    location: 'Lyon Part-Dieu, France',
    propertyType: 'Bureaux',
    description:
      "Immeuble de bureaux de nouvelle génération de 4 200 m² à deux pas de la gare Part-Dieu, labellisé HQE. Ses plateaux flexibles, ses espaces de coworking et ses terrasses végétalisées attirent des locataires tertiaires de premier plan sous baux longs.",
    totalTokens: 3000,
    soldTokens: 2820,
    priceUnits: 180,
    expectedYieldPercent: 7.1,
    isPublished: true,
    createdAt: dateDaysAgo(48),
  },
  {
    propertyId: '4',
    slug: 'galerie',
    title: 'Galerie Saint-Honoré',
    location: 'Bordeaux, France',
    propertyType: 'Local commercial',
    description:
      "En plein cœur du triangle d'or bordelais, ce local commercial de 180 m² bénéficie d'une vitrine d'angle à forte visibilité et d'un emplacement piéton très passant. Le bail en cours, signé avec une enseigne nationale, garantit un revenu locatif stable et indexé.",
    totalTokens: 900,
    soldTokens: 318,
    priceUnits: 320,
    expectedYieldPercent: 8.2,
    isPublished: true,
    createdAt: dateDaysAgo(9),
  },
  {
    propertyId: '5',
    slug: 'campus',
    title: 'Résidence Campus',
    location: 'Toulouse, France',
    propertyType: 'Résidence étudiante',
    description:
      "À dix minutes du campus de Rangueil, cette résidence étudiante de 110 logements meublés propose des studios connectés, un espace de travail partagé et une laverie. La forte demande étudiante et les baux mobilité courts assurent un taux d'occupation élevé toute l'année.",
    totalTokens: 1600,
    soldTokens: 896,
    priceUnits: 150,
    expectedYieldPercent: 6.8,
    isPublished: true,
    createdAt: dateDaysAgo(37),
  },
  {
    propertyId: '6',
    slug: 'riad',
    title: 'Riad Al Andalous',
    location: 'Marrakech, Maroc',
    propertyType: 'Riad',
    description:
      "Au sein de la médina de Marrakech, ce riad du XIXe siècle restauré déploie sept suites autour d'un patio planté d'orangers et d'une piscine en zellige. Exploité en maison d'hôtes de charme, il séduit une clientèle internationale en quête d'authenticité.",
    totalTokens: 1000,
    soldTokens: 640,
    priceUnits: 220,
    expectedYieldPercent: 7.6,
    isPublished: true,
    createdAt: dateDaysAgo(21),
  },
];

/** Portefeuille initial du compte de démonstration (en parts, pas en unité minimale). */
const INVESTOR_HOLDINGS = { 1: 96, 2: 150, 3: 45, 5: 64, 6: 50 };

const OTHER_HOLDINGS = {
  [lower(OTHER_INVESTORS[0])]: { 1: 120, 2: 80, 3: 300, 4: 40, 5: 90, 6: 60 },
  [lower(OTHER_INVESTORS[1])]: { 1: 60, 3: 150, 5: 30 },
  [lower(OTHER_INVESTORS[2])]: { 2: 45, 6: 25 },
};

/**
 * Plan des dépôts de loyers passés.
 * `eligible` = nombre de parts éligibles au moment du snapshot (totalEligible).
 * `claimed` = le compte de démonstration a-t-il déjà réclamé cette distribution ?
 */
const DISTRIBUTION_PLAN = [
  // Villa Azur
  { propertyId: '1', amountUnits: 6400, eligible: 1040, monthsAgo: 5, claimed: true },
  { propertyId: '1', amountUnits: 6400, eligible: 1040, monthsAgo: 4, claimed: true },
  { propertyId: '1', amountUnits: 6400, eligible: 1040, monthsAgo: 3, claimed: true },
  { propertyId: '1', amountUnits: 6400, eligible: 1040, daysAgo: 6, claimed: false },
  // Les Jardins Haussmann
  { propertyId: '2', amountUnits: 4200, eligible: 1500, monthsAgo: 5, claimed: true },
  { propertyId: '2', amountUnits: 4200, eligible: 1500, monthsAgo: 3, claimed: true },
  { propertyId: '2', amountUnits: 4200, eligible: 1500, daysAgo: 3, claimed: false },
  // Horizon Business Center
  { propertyId: '3', amountUnits: 9000, eligible: 2800, monthsAgo: 6, claimed: true },
  { propertyId: '3', amountUnits: 9000, eligible: 2800, monthsAgo: 3, claimed: true },
  { propertyId: '3', amountUnits: 9000, eligible: 2800, daysAgo: 9, claimed: false },
  // Résidence Campus
  { propertyId: '5', amountUnits: 3200, eligible: 880, monthsAgo: 4, claimed: true },
  { propertyId: '5', amountUnits: 3200, eligible: 880, daysAgo: 4, claimed: false },
  // Riad Al Andalous
  { propertyId: '6', amountUnits: 2750, eligible: 640, monthsAgo: 4, claimed: true },
  { propertyId: '6', amountUnits: 2750, eligible: 640, daysAgo: 2, claimed: false },
];

function buildProperties() {
  return PROPERTY_SEEDS.map((seed) => ({
    propertyId: seed.propertyId,
    title: seed.title,
    location: seed.location,
    metadataURI: `ipfs://valorim-demo/properties/${seed.slug}.json`,
    imageUrl: `${IMG}/${seed.slug}-cover.jpg`,
    gallery: [`${IMG}/${seed.slug}-1.jpg`, `${IMG}/${seed.slug}-2.jpg`, `${IMG}/${seed.slug}-3.jpg`],
    description: seed.description,
    totalTokens: String(seed.totalTokens),
    soldTokens: String(seed.soldTokens),
    availableTokens: String(seed.totalTokens - seed.soldTokens),
    pricePerToken: toRaw(seed.priceUnits),
    isPublished: seed.isPublished,
    expectedYieldPercent: seed.expectedYieldPercent,
    propertyType: seed.propertyType,
    createdAt: seed.createdAt,
  }));
}

function buildHoldings() {
  return {
    [lower(INVESTOR_ADDRESS)]: Object.fromEntries(
      Object.entries(INVESTOR_HOLDINGS).map(([id, qty]) => [id, qty]),
    ),
    ...OTHER_HOLDINGS,
  };
}

function buildDistributions(holdings) {
  const entries = DISTRIBUTION_PLAN.map((plan) => {
    const timestamp =
      plan.daysAgo !== undefined
        ? dateDaysAgo(plan.daysAgo, 9)
        : dateMonthsAgo(plan.monthsAgo, 5, 10);
    return { ...plan, timestamp };
  }).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  const investorKey = lower(INVESTOR_ADDRESS);
  const baseBlock = 8_424_100;

  return entries.map((entry, index) => {
    const totalAmountRaw = toRaw(entry.amountUnits);
    const totalAmount = BigInt(totalAmountRaw);
    const eligible = BigInt(entry.eligible);
    const claims = {};
    let totalClaimed = 0n;

    // Compte de démonstration
    const investorBalance = BigInt(holdings[investorKey]?.[entry.propertyId] ?? 0);
    if (investorBalance > 0n) {
      const share = (totalAmount * investorBalance) / eligible;
      if (share > 0n) {
        claims[investorKey] = {
          amount: share.toString(),
          claimed: Boolean(entry.claimed),
          claimedAt: entry.claimed
            ? new Date(new Date(entry.timestamp).getTime() + 2 * 24 * 3600 * 1000).toISOString()
            : null,
          claimTxHash: entry.claimed ? fakeHash(`claim-${index}-${investorKey}`) : null,
        };
        if (entry.claimed) totalClaimed += share;
      }
    }

    // Autres investisseurs (toujours réclamés pour un historique réaliste)
    OTHER_INVESTORS.forEach((investor, otherIndex) => {
      const balance = BigInt(holdings[lower(investor)]?.[entry.propertyId] ?? 0);
      if (balance <= 0n) return;
      const share = (totalAmount * balance) / eligible;
      if (share <= 0n) return;
      claims[lower(investor)] = {
        amount: share.toString(),
        claimed: true,
        claimedAt: new Date(
          new Date(entry.timestamp).getTime() + (otherIndex + 1) * 24 * 3600 * 1000,
        ).toISOString(),
        claimTxHash: fakeHash(`claim-${index}-${investor}`),
      };
      totalClaimed += share;
    });

    return {
      distributionId: String(index + 1),
      propertyId: entry.propertyId,
      totalAmount: totalAmountRaw,
      totalEligible: entry.eligible,
      snapshotBlock: baseBlock + index * 2_150,
      timestamp: entry.timestamp,
      totalClaimed: totalClaimed.toString(),
      claims,
      // Champs d'indexation (non contractuels, pratiques pour l'admin et l'activité récente)
      txHash: fakeHash(`deposit-${index}-${entry.propertyId}`),
      depositor: ADMIN_ADDRESS,
    };
  });
}

/**
 * Crée une base de démonstration neuve (deep clone) à chaque reset.
 * @returns {object}
 */
export function createInitialMockDb() {
  const properties = buildProperties();
  const holdings = buildHoldings();
  const distributions = buildDistributions(holdings);

  return {
    wallet: {
      connected: false,
      address: INVESTOR_ADDRESS,
      chainOverride: null,
    },
    admins: [lower(ADMIN_ADDRESS)],
    tokenBalances: {
      [lower(INVESTOR_ADDRESS)]: toRaw(INITIAL_INVESTOR_BALANCE_UNITS),
      [lower(OTHER_INVESTORS[0])]: toRaw(12_000),
      [lower(OTHER_INVESTORS[1])]: toRaw(8_500),
      [lower(OTHER_INVESTORS[2])]: toRaw(5_000),
    },
    allowances: {},
    properties,
    nextPropertyId: properties.length + 1,
    holdings,
    distributions,
    nextDistributionId: distributions.length + 1,
    currentBlock: 8_453_210,
  };
}

/** Réinitialise une base existante avec les données initiales (utilisé par resetMockData). */
export function resetMockDbInPlace(db) {
  const fresh = createInitialMockDb();
  Object.keys(db).forEach((key) => {
    delete db[key];
  });
  Object.assign(db, fresh);
  return db;
}

export default {
  EXPECTED_NETWORK,
  INVESTOR_ADDRESS,
  ADMIN_ADDRESS,
  OTHER_INVESTORS,
  PAYMENT_TOKEN_SYMBOL,
  PAYMENT_TOKEN_DECIMALS,
  createInitialMockDb,
  resetMockDbInPlace,
  toRaw,
};
