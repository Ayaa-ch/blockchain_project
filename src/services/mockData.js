/**
 * Données de démonstration des mocks (aucune blockchain, aucun wallet requis).
 *
 * Modèle des contrats réels :
 * - un bien = { propertyId, name, location, metadataURI } (pas de prix ni de stock) ;
 * - les prix et le stock viennent d'ANNONCES (listings) : { listingId, seller, propertyId,
 *   quantity, pricePerShareWei } ;
 * - le prix des parts est en ETH (18 décimales), les revenus dans le token MRI.
 *
 * La base contient 6 biens (dont un sans annonce et un avec une annonce vendue),
 * un portefeuille de démonstration, un historique de distributions de loyers
 * et des soldes en token de paiement (MRI, 18 décimales).
 *
 * Tous les montants `uint256` sont des chaînes en unité minimale.
 */

import env from '../config/env.js';

export const PAYMENT_TOKEN_DECIMALS = env.paymentTokenDecimals;
export const PAYMENT_TOKEN_SYMBOL = env.paymentTokenSymbol;
/** 1 token en unité minimale : 10^18 par défaut. */
export const UNIT = 10n ** BigInt(PAYMENT_TOKEN_DECIMALS);

/** Décimales et unité du prix des parts (ETH). */
export const ETH_DECIMALS = 18;
export const ETH_UNIT = 10n ** BigInt(ETH_DECIMALS);

/** Convertit un montant ETH décimal (« 0.52 ») en wei (chaîne). */
export function toEthWei(value) {
  const text = String(value ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(text)) return '0';
  const [integerPart, fractionPart = ''] = text.split('.');
  const fraction = fractionPart.slice(0, ETH_DECIMALS).padEnd(ETH_DECIMALS, '0');
  return (BigInt(integerPart || '0') * ETH_UNIT + BigInt(fraction || '0')).toString();
}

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

/** Solde initial du compte de démonstration : 125 000 MRI. */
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

/**
 * Définition des 6 biens de démonstration.
 * `listings` : annonces du marché secondaire (une quantité à 0 = annonce vendue).
 */
const PROPERTY_SEEDS = [
  {
    propertyId: '1',
    slug: 'villa-azur',
    name: 'Villa Azur',
    location: 'Saint-Jean-Cap-Ferrat, France',
    propertyType: 'Villa',
    description:
      "Nichée sur les hauteurs de Saint-Jean-Cap-Ferrat, cette villa contemporaine de 320 m² ouvre sur la Méditerranée depuis sa piscine à débordement et sa terrasse en pierre naturelle. Cinq chambres, un jardin méditerranéen de 1 800 m² et un accès privé à la mer composent un bien d'exception, loué à une clientèle internationale.",
    totalTokens: 1200,
    expectedYieldPercent: 6.4,
    createdAt: dateDaysAgo(75),
    listings: [
      { seller: OTHER_INVESTORS[0], quantity: 120, priceEth: '0.5' },
      { seller: INVESTOR_ADDRESS, quantity: 60, priceEth: '0.52' },
      { seller: OTHER_INVESTORS[1], quantity: 0, priceEth: '0.55' },
    ],
  },
  {
    propertyId: '2',
    slug: 'haussmann',
    name: 'Les Jardins Haussmann',
    location: 'Paris 7e, France',
    propertyType: 'Appartement',
    description:
      "Au cœur du 7e arrondissement, cet appartement de réception de 145 m² associe moulures d'époque, parquet en point de Hongrie et volumes baignés de lumière. Sa situation rare, entre le Bon Marché et les Invalides, assure une demande locative durable et un patrimoine solide.",
    totalTokens: 2000,
    expectedYieldPercent: 4.9,
    createdAt: dateDaysAgo(62),
    listings: [
      { seller: OTHER_INVESTORS[0], quantity: 80, priceEth: '0.25' },
      { seller: INVESTOR_ADDRESS, quantity: 100, priceEth: '0.26' },
    ],
  },
  {
    propertyId: '3',
    slug: 'horizon',
    name: 'Horizon Business Center',
    location: 'Lyon Part-Dieu, France',
    propertyType: 'Bureaux',
    description:
      "Immeuble de bureaux de nouvelle génération de 4 200 m² à deux pas de la gare Part-Dieu, labellisé HQE. Ses plateaux flexibles, ses espaces de coworking et ses terrasses végétalisées attirent des locataires tertiaires de premier plan sous baux longs.",
    totalTokens: 3000,
    expectedYieldPercent: 7.1,
    createdAt: dateDaysAgo(48),
    listings: [{ seller: OTHER_INVESTORS[1], quantity: 150, priceEth: '0.18' }],
  },
  {
    propertyId: '4',
    slug: 'galerie',
    name: 'Galerie Saint-Honoré',
    location: 'Bordeaux, France',
    propertyType: 'Local commercial',
    description:
      "En plein cœur du triangle d'or bordelais, ce local commercial de 180 m² bénéficie d'une vitrine d'angle à forte visibilité et d'un emplacement piéton très passant. Le bail en cours, signé avec une enseigne nationale, garantit un revenu locatif stable et indexé.",
    totalTokens: 900,
    expectedYieldPercent: 8.2,
    createdAt: dateDaysAgo(9),
    // Bien sans annonce : invisible dans la marketplace tant qu'aucune annonce n'est publiée.
    listings: [],
  },
  {
    propertyId: '5',
    slug: 'campus',
    name: 'Résidence Campus',
    location: 'Toulouse, France',
    propertyType: 'Résidence étudiante',
    description:
      "À dix minutes du campus de Rangueil, cette résidence étudiante de 110 logements meublés propose des studios connectés, un espace de travail partagé et une laverie. La forte demande étudiante et les baux mobilité courts assurent un taux d'occupation élevé toute l'année.",
    totalTokens: 1600,
    expectedYieldPercent: 6.8,
    createdAt: dateDaysAgo(37),
    listings: [
      { seller: INVESTOR_ADDRESS, quantity: 40, priceEth: '0.15' },
      { seller: OTHER_INVESTORS[0], quantity: 50, priceEth: '0.16' },
    ],
  },
  {
    propertyId: '6',
    slug: 'riad',
    name: 'Riad Al Andalous',
    location: 'Marrakech, Maroc',
    propertyType: 'Riad',
    description:
      "Au sein de la médina de Marrakech, ce riad du XIXe siècle restauré déploie sept suites autour d'un patio planté d'orangers et d'une piscine en zellige. Exploité en maison d'hôtes de charme, il séduit une clientèle internationale en quête d'authenticité.",
    totalTokens: 1000,
    expectedYieldPercent: 7.6,
    createdAt: dateDaysAgo(21),
    listings: [{ seller: OTHER_INVESTORS[2], quantity: 25, priceEth: '0.22' }],
  },
];

/** Portefeuille initial du compte de démonstration (en parts, pas en unité minimale). */
const INVESTOR_HOLDINGS = { 1: 96, 2: 150, 3: 45, 4: 100, 5: 64, 6: 50 };

const OTHER_HOLDINGS = {
  [lower(OTHER_INVESTORS[0])]: { 1: 120, 2: 80, 3: 300, 4: 40, 5: 90, 6: 60 },
  [lower(OTHER_INVESTORS[1])]: { 1: 60, 3: 150, 5: 30 },
  [lower(OTHER_INVESTORS[2])]: { 2: 45, 6: 25 },
};

function buildProperties() {
  let nextListingId = 1;
  const properties = PROPERTY_SEEDS.map((seed) => {
    const listings = (seed.listings ?? []).map((listing) => {
      const listingId = String(nextListingId);
      nextListingId += 1;
      return {
        listingId,
        seller: lower(listing.seller),
        propertyId: seed.propertyId,
        quantity: String(listing.quantity),
        pricePerShareWei: toEthWei(listing.priceEth),
      };
    });
    return {
      propertyId: seed.propertyId,
      name: seed.name,
      location: seed.location,
      metadataURI: `ipfs://valorim-demo/properties/${seed.slug}.json`,
      imageUrl: `${IMG}/${seed.slug}-cover.jpg`,
      gallery: [`${IMG}/${seed.slug}-1.jpg`, `${IMG}/${seed.slug}-2.jpg`, `${IMG}/${seed.slug}-3.jpg`],
      description: seed.description,
      totalTokens: String(seed.totalTokens),
      expectedYieldPercent: seed.expectedYieldPercent,
      propertyType: seed.propertyType,
      createdAt: seed.createdAt,
      listings,
    };
  });
  return { properties, nextListingId };
}

function buildHoldings() {
  return {
    [lower(INVESTOR_ADDRESS)]: Object.fromEntries(
      Object.entries(INVESTOR_HOLDINGS).map(([id, qty]) => [id, qty]),
    ),
    ...OTHER_HOLDINGS,
  };
}

/** Revenus locatifs mensuels de référence par bien (en unités, données de démo). */
const MONTHLY_INCOME_UNITS = { 1: 6400, 2: 4200, 3: 9000, 4: 2400, 5: 3200, 6: 2750 };
/** Parts éligibles au moment du snapshot (proche des parts vendues). */
const ELIGIBLE_TOKENS = { 1: 1040, 2: 1500, 3: 2800, 4: 310, 5: 880, 6: 640 };

/**
 * Historique de démonstration sur 12 mois : une distribution par mois et par bien,
 * montants variés, mélange de distributions réclamées et en attente.
 */
function buildMonthlyDistributionPlan() {
  const plan = [];
  PROPERTY_SEEDS.forEach((seed, propertyIndex) => {
    for (let monthsAgo = 11; monthsAgo >= 0; monthsAgo -= 1) {
      const wobble = 0.82 + (((propertyIndex * 7 + monthsAgo * 3) % 9) / 9) * 0.36;
      const amountUnits = Math.round(MONTHLY_INCOME_UNITS[seed.propertyId] * wobble);
      const claimed =
        monthsAgo === 0 ? false : monthsAgo >= 2 ? true : propertyIndex % 2 === 0;
      plan.push({
        propertyId: seed.propertyId,
        amountUnits,
        eligible: ELIGIBLE_TOKENS[seed.propertyId],
        monthsAgo,
        claimed,
      });
    }
  });
  return plan;
}

function buildDistributions(holdings) {
  const entries = buildMonthlyDistributionPlan()
    .map((plan, index) => {
      let timestamp =
        plan.daysAgo !== undefined
          ? dateDaysAgo(plan.daysAgo, 9)
          : dateMonthsAgo(plan.monthsAgo, 5, 10);
      // Une distribution ne peut pas être datée dans le futur (mois courant).
      if (new Date(timestamp).getTime() > Date.now()) timestamp = dateDaysAgo(2 + (index % 5), 9);
      return { ...plan, timestamp };
    })
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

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
  const { properties, nextListingId } = buildProperties();
  const holdings = buildHoldings();
  const distributions = buildDistributions(holdings);

  return {
    wallet: {
      connected: false,
      address: INVESTOR_ADDRESS,
      chainOverride: null,
    },
    admins: [lower(ADMIN_ADDRESS)],
    // Propriétaire du contrat des biens (rôle owner, distinct du rôle déposant).
    propertyOwner: lower(ADMIN_ADDRESS),
    paused: false,
    tokenBalances: {
      [lower(INVESTOR_ADDRESS)]: toRaw(INITIAL_INVESTOR_BALANCE_UNITS),
      [lower(OTHER_INVESTORS[0])]: toRaw(12_000),
      [lower(OTHER_INVESTORS[1])]: toRaw(8_500),
      [lower(OTHER_INVESTORS[2])]: toRaw(5_000),
    },
    ethBalances: {
      [lower(INVESTOR_ADDRESS)]: toEthWei('12'),
      [lower(OTHER_INVESTORS[0])]: toEthWei('4'),
      [lower(OTHER_INVESTORS[1])]: toEthWei('3'),
      [lower(OTHER_INVESTORS[2])]: toEthWei('2'),
    },
    allowances: {},
    properties,
    nextPropertyId: properties.length + 1,
    nextListingId,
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
  ETH_DECIMALS,
  createInitialMockDb,
  resetMockDbInPlace,
  toRaw,
  toEthWei,
};
