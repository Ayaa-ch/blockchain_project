/**
 * SOURCE UNIQUE des noms exacts des fonctions de contrat et des événements.
 *
 * Règle d'architecture : ces noms ne doivent JAMAIS apparaître dans un composant ou une page.
 * - Les mocks s'en servent pour documenter la correspondance façade → contrat.
 * - Le développeur des services réels (membre 4) les utilise pour construire les appels ethers/viem.
 *
 * Si un nom de contrat évolue côté Solidity, il suffit de le modifier ici (puis dans le service réel).
 */
export const CONTRACT_NAMES = Object.freeze({
  /** Contrat de biens tokenisés (RealEstateToken) */
  property: Object.freeze({
    getProperty: 'getProperty',
    createProperty: 'createProperty',
    getTokenBalance: 'getTokenBalance',
    getPortfolio: 'getPortfolio',
    /** Extension admin : liste complète des biens (brouillons inclus) */
    getAllProperties: 'getAllProperties',
    owner: 'owner',
    paused: 'paused',
  }),

  /** Contrat de marché secondaire (Marketplace) */
  marketplace: Object.freeze({
    getListings: 'getListings',
    buyShares: 'buyShares',
    createListing: 'createListing',
    cancelListing: 'cancelListing',
    setApprovalForAll: 'setApprovalForAll',
  }),

  /** Contrat RentalIncomeDistributor (noms définis par le membre 2) */
  income: Object.freeze({
    getTotalPendingDividends: 'getTotalPendingDividends',
    getPropertyDistributions: 'getPropertyDistributions',
    getDistribution: 'getDistribution',
    hasClaimed: 'hasClaimed',
    getPendingDividend: 'getPendingDividend',
    claimDividend: 'claimDividend',
    approve: 'approve',
    depositRentalIncome: 'depositRentalIncome',
  }),

  /** Token de paiement / revenus ERC-20 (MRI) */
  token: Object.freeze({
    balanceOf: 'balanceOf',
    allowance: 'allowance',
    approve: 'approve',
    mint: 'mint',
  }),

  /** Contrôle d'accès (rôles) */
  access: Object.freeze({
    isAdmin: 'isAdmin',
    depositorRole: 'DEPOSITOR_ROLE',
    hasRole: 'hasRole',
  }),

  /** Événements émis par RentalIncomeDistributor (référence pour l'indexation / l'historique) */
  events: Object.freeze({
    RentalIncomeDeposited: 'RentalIncomeDeposited',
    DividendClaimed: 'DividendClaimed',
  }),
});

/**
 * Signatures des événements, pour référence (indexation des logs côté service réel).
 * RentalIncomeDeposited(distributionId, propertyId, depositor, amount, snapshotBlock, totalEligible)
 * DividendClaimed(distributionId, propertyId, investor, amount)
 */
export const CONTRACT_EVENT_SIGNATURES = Object.freeze({
  RentalIncomeDeposited:
    'RentalIncomeDeposited(uint256 indexed distributionId, uint256 indexed propertyId, address indexed depositor, uint256 amount, uint256 snapshotBlock, uint256 totalEligible)',
  DividendClaimed:
    'DividendClaimed(uint256 indexed distributionId, uint256 indexed propertyId, address indexed investor, uint256 amount)',
});

export default CONTRACT_NAMES;
