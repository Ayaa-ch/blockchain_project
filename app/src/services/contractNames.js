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

/**
 * ATTENTION — noms historiques de CONTRACT_NAMES et contrats réels.
 *
 * Les noms du haut de ce fichier ont été écrits avant de connaître les contrats.
 * Plusieurs NE CORRESPONDENT PAS aux archives vérifiées :
 *   - getListings, getPortfolio, getTokenBalance, getAllProperties, isAdmin et
 *     paused du contrat de biens n'existent pas sous cette forme.
 *   - Le Marketplace n'a pas getListings(propertyId) : il expose getActiveListingIds()
 *     puis getListing(listingId). Il n'est ni Ownable ni pausable.
 *   - RealEstateToken hérite de Ownable (owner()) et d'ERC1155 (balanceOf(account, id)).
 *   - Seul RentalIncomeDistributor est pausable (Pausable : paused()).
 *
 * Calcul des fonctions de façade dans les services réels :
 *   getListings(propertyId)   → getActiveListingIds() puis getListing(id) pour chaque id,
 *                               filtrer sur listing.propertyId === propertyId et active
 *   getListedProperties()     → parcourir les biens de 1 à getPropertyCount(), garder ceux
 *                               qui ont au moins une annonce active (puis joindre les champs)
 *   getPortfolio(account)     → pour chaque bien : balanceOf(account, propertyId)
 *   getTokenBalance(propertyId, account) → balanceOf(account, propertyId)
 *   isAdmin(address)          → RealEstateToken.owner() === address
 *                               OU RentalIncomeDistributor.hasRole(DEPOSITOR_ROLE, address)
 *   getContractStatus()       → RentalIncomeDistributor.paused() (seul contrat pausable)
 *
 * Sources vérifiées : RealEstateProject-khouloud.zip et rental-distribution.zip
 * (contrats Solidity + ABI compilés dans artifacts/).
 */
export const REAL_CONTRACT_FUNCTIONS = Object.freeze({
  realEstateToken: Object.freeze({
    /** getProperty(uint256 propertyId) → { propertyId, name, location, metadataURI, exists } */
    getProperty: 'getProperty',
    /** getPropertyCount() → uint256 */
    getPropertyCount: 'getPropertyCount',
    /** createProperty(string name, string location, string metadataURI, uint256 initialSupply, address initialHolder) → uint256 propertyId (onlyOwner) */
    createProperty: 'createProperty',
    /** getCurrentTotalSupply(uint256 id) → uint256 (hérité de ERC1155Checkpoints) */
    getCurrentTotalSupply: 'getCurrentTotalSupply',
    /** balanceOf(address account, uint256 id) → uint256 (ordre ERC-1155 : compte d'abord) */
    balanceOf: 'balanceOf',
    /** balanceOfBatch(address[] accounts, uint256[] ids) → uint256[] */
    balanceOfBatch: 'balanceOfBatch',
    /** setApprovalForAll(address operator, bool approved) (hérité de ERC-1155) */
    setApprovalForAll: 'setApprovalForAll',
    /** isApprovedForAll(address account, address operator) → bool */
    isApprovedForAll: 'isApprovedForAll',
    /** owner() → address (Ownable) */
    owner: 'owner',
    /** getPastBalance(address account, uint256 id, uint256 blockNumber) → uint256 */
    getPastBalance: 'getPastBalance',
    /** getPastTotalSupply(uint256 id, uint256 blockNumber) → uint256 */
    getPastTotalSupply: 'getPastTotalSupply',
  }),
  marketplace: Object.freeze({
    /** getActiveListingIds() → uint256[] */
    getActiveListingIds: 'getActiveListingIds',
    /** getListing(uint256 listingId) → { listingId, seller, propertyId, quantity, pricePerShare, active } */
    getListing: 'getListing',
    /** getListingCount() → uint256 */
    getListingCount: 'getListingCount',
    /** buyShares(uint256 listingId, uint256 quantity) payable (value = pricePerShare × quantity, montant exact) */
    buyShares: 'buyShares',
    /** createListing(uint256 propertyId, uint256 quantity, uint256 pricePerShare) → uint256 listingId */
    createListing: 'createListing',
    /** cancelListing(uint256 listingId) */
    cancelListing: 'cancelListing',
  }),
  distributor: Object.freeze({
    /** depositRentalIncome(uint256 propertyId, uint256 amount) → uint256 distributionId (DEPOSITOR_ROLE, whenNotPaused) */
    depositRentalIncome: 'depositRentalIncome',
    /** claimDividend(uint256 propertyId, uint256 distributionId) (whenNotPaused) */
    claimDividend: 'claimDividend',
    /** getPendingDividend(uint256 propertyId, uint256 distributionId, address investor) → uint256 */
    getPendingDividend: 'getPendingDividend',
    /** getTotalPendingDividends(uint256 propertyId, address investor) → uint256 */
    getTotalPendingDividends: 'getTotalPendingDividends',
    /** getPropertyDistributions(uint256 propertyId) → uint256[] */
    getPropertyDistributions: 'getPropertyDistributions',
    /** getDistribution(uint256 distributionId) → { propertyId, totalAmount, totalEligible, snapshotBlock, timestamp, totalClaimed } */
    getDistribution: 'getDistribution',
    /** hasClaimed(uint256 distributionId, address investor) → bool */
    hasClaimed: 'hasClaimed',
    /** hasRole(bytes32 role, address account) → bool */
    hasRole: 'hasRole',
    /** DEPOSITOR_ROLE() → bytes32 */
    depositorRole: 'DEPOSITOR_ROLE',
    /** paused() → bool (Pausable) */
    paused: 'paused',
  }),
  paymentToken: Object.freeze({
    /** balanceOf(address account) → uint256 */
    balanceOf: 'balanceOf',
    /** allowance(address owner, address spender) → uint256 */
    allowance: 'allowance',
    /** approve(address spender, uint256 value) → bool */
    approve: 'approve',
    /** mint(address account, uint256 amount) (MockERC20 : sans contrôle d'accès) */
    mint: 'mint',
  }),
});

export default CONTRACT_NAMES;
