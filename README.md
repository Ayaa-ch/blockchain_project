# Valorim

Plateforme d'investissement immobilier fractionné sur Ethereum.

- **Frontend** : React 18 + Vite, JavaScript documenté en JSDoc, Tailwind CSS, lucide-react,
  recharts et React Router. L'interface est en français.
- **Contrats** : Solidity (dossier `contracts/` et projet Hardhat de référence dans
  `RealEstateProject_khouloud/`).

Le frontend fonctionne **entièrement avec des mocks** par défaut (`VITE_USE_MOCKS=true`) :
aucun wallet ni blockchain requis pour parcourir et tester toute l'application.

## Démarrage

```bash
git clone https://github.com/Ayaa-ch/blockchain_project.git
cd blockchain_project
npm install
npm run dev        # http://localhost:5173
npm run build      # build de production dans dist/
npm run preview    # prévisualisation du build (http://localhost:4173)
```

Prérequis : **Node.js 18 ou plus** et npm.

Aucun fichier `.env` n'est nécessaire pour démarrer : toutes les variables ont une valeur de
repli. Pour personnaliser, copiez `.env.example` en `.env`.

## Configuration

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `VITE_USE_MOCKS` | `true` | `true` = services simulés, `false` = services réels |
| `VITE_CHAIN_ID` | `11155111` | Chain ID du réseau attendu (Sepolia) |
| `VITE_CHAIN_NAME` | `Sepolia` | Nom affiché du réseau |
| `VITE_EXPLORER_URL` | `https://sepolia.etherscan.io` | Explorateur pour les liens de transaction |
| `VITE_PAYMENT_TOKEN_SYMBOL` | `MRI` | Symbole du token de revenus |
| `VITE_PAYMENT_TOKEN_DECIMALS` | `18` | Décimales du token de revenus |
| `VITE_REAL_ESTATE_TOKEN_ADDRESS` | — | Adresse du contrat des biens (RealEstateToken) |
| `VITE_MARKETPLACE_ADDRESS` | — | Adresse du marché secondaire (Marketplace) |
| `VITE_DISTRIBUTOR_ADDRESS` | — | Adresse du distributeur de loyers (RentalIncomeDistributor) |
| `VITE_PAYMENT_TOKEN_ADDRESS` | — | Adresse du token MRI (ERC-20) |

## Modèle des contrats

Deux monnaies distinctes :

- **prix des parts** : en **ETH** (18 décimales, wei) ;
- **revenus locatifs** : dans le token **MRI** (ERC-20, 18 décimales).

Un bien ne porte ni prix ni stock. Le contrat des biens expose
`{ propertyId, name, location, metadataURI }`, et le marché secondaire gère des **annonces** :

```js
Listing = { listingId, seller, propertyId, quantity, pricePerShareWei, pricePerShareEth, isMine }
```

Plusieurs annonces peuvent exister pour un même bien, à des prix différents.

La façade `src/services` traduit ce modèle vers l'objet `Property` utilisé par les pages
(sans changer les noms de champs : `title`, `totalTokens`, `availableTokens`, `soldTokens`,
`pricePerToken`, `isPublished`), avec en plus `listings` et `priceCurrency: 'ETH'` :

- `title = name`
- `availableTokens = somme des quantités des annonces actives`
- `soldTokens = totalTokens - availableTokens`
- `pricePerToken = prix de l'annonce active la moins chère` (wei)
- `isPublished = au moins une annonce active`

## Mode démonstration

Biens, annonces, soldes, portefeuille et distributions sont simulés en mémoire. Le menu
**Démo** n'est pas affiché : les scénarios se changent depuis la console du navigateur.

```js
const { setMockScenario, resetMockData } = await import('/src/services/index.js');
setMockScenario('wrongNetwork'); // refetch automatique de l'UI
resetMockData();                 // remet biens, soldes, portefeuille et distributions à zéro
```

| Scénario | Effet |
| --- | --- |
| `default` | Fonctionnement normal |
| `walletNotInstalled` | Wallet absent : connexion impossible, modale d'installation MetaMask |
| `wrongNetwork` | Wallet sur Ethereum Mainnet : bandeau « Mauvais réseau » |
| `userRejects` | Chaque signature/connexion est refusée (`USER_REJECTED`) |
| `txFails` | La transaction part puis est rejetée (`TX_REVERTED`) |
| `emptyMarketplace` | Aucun bien publié |
| `slowNetwork` | Appels et transactions ralentis (squelettes visibles) |
| `contractPaused` | Contrats en pause : bandeau d'information, achats/ventes/dépôts/réclamations désactivés |

**Wallet de démonstration** : `0x7A3f…B7f9`, investisseur **et administrateur** (page `/admin`),
125 000 MRI au départ. Le bouton « Obtenir des MRI de test » du menu wallet crédite le compte.
Les données vivent en mémoire : un rechargement de page réinitialise la démo. Cliquez sur
« Connecter mon wallet » pour l'activer.

## Architecture

```
src/
├── components/        # ui, layout, wallet, transactions, business, dashboard, portfolio,
│                      # marketplace, illustrations
├── config/env.js      # configuration Vite + adresses des contrats + URLs de l'explorateur
├── context/           # ThemeContext, ToastContext, WalletContext
├── hooks/             # useAsync, useWallet, useProperties, useProperty, usePortfolio,
│                      # useIncome, useRevenueAnalytics, useTransaction
├── lib/               # cn, format (montants/dates/ETH), analytics (agrégations), csv
├── pages/             # Home, Marketplace, PropertyDetail, Dashboard, Portfolio, Admin, NotFound
└── services/          # point d'entrée unique + mocks + squelettes réels + contractNames
```

**Règle d'or** : les composants et les pages n'importent que `src/services/index.js`
(`walletService`, `propertyService`, `incomeService`, `getErrorMessage`, fonctions de formatage…).
Jamais d'ethers, d'ABI, d'adresses ni de noms de contrat dans l'UI : ils restent dans
`src/services/` (`contractNames.js` les isole).

Tous les montants `uint256` circulent en **chaînes d'unités minimales** ; les calculs passent par
`BigInt` (`multiplyRaw`, `addRaw`, `ratioPercent`…) et l'affichage par `formatEthAmount`
(prix des parts, 4 chiffres significatifs), `formatCurrency` (revenus MRI), `formatNumber` ou
`formatPercent`.

## Correspondance façade → contrat

Les noms exacts des fonctions de contrat sont dans `src/services/contractNames.js`. Les services
réels sont des squelettes dans `src/services/{walletService,propertyService,incomeService}.js` :
ils lèvent `CONTRACT_UNAVAILABLE` tant qu'ils ne sont pas branchés (l'app compile avec
`VITE_USE_MOCKS=false`).

| Façade (UI) | Contrat | Remarques |
| --- | --- | --- |
| `walletService.isWalletAvailable()` | détection `window.ethereum` | synchrone |
| `walletService.connectWallet()` | `eth_requestAccounts` + `eth_chainId` | `{address, chainId, isCorrectNetwork}` |
| `walletService.getConnectedAddress()` | `eth_accounts` | `string \| null` |
| `walletService.disconnectWallet()` | cache local | MetaMask ne révoque pas la permission |
| `walletService.getNetwork()` | `eth_chainId` comparé à `VITE_CHAIN_ID` | `{chainId, name, isExpected}` |
| `walletService.switchToExpectedNetwork()` | `wallet_switchEthereumChain` | ajouter la chaîne si erreur 4902 |
| `walletService.subscribeToWalletEvents()` | `provider.on('accountsChanged' \| 'chainChanged')` | renvoie un désabonnement |
| `walletService.isAdmin(address)` | `owner()` **ou** `hasRole(DEPOSITOR_ROLE, address)` | vrai pour le propriétaire du contrat des biens ou un déposant |
| `walletService.getPaymentTokenBalance(account)` | `token.balanceOf` | **extension de façade** |
| `walletService.getNativeBalance(account)` | `provider.getBalance` | **extension de façade** (achat en ETH) |
| `walletService.getContractStatus()` | `paused()` | **extension de façade** (bandeau de pause) |
| `walletService.mintTestTokens(amount)` | `token.mint` | **extension démo** |
| `propertyService.getListedProperties()` | `marketplace.getListings()` agrégé | biens avec au moins une annonce |
| `propertyService.getProperty(id)` | `realEstateToken.getProperty(id)` | |
| `propertyService.getAvailableTokens(id)` | somme des annonces actives | |
| `propertyService.getListings(id)` | `marketplace.getListings(id)` | `Listing[]` triées par prix |
| `propertyService.buyTokens(id, amount, {onSubmitted})` | `marketplace.buyShares(listingId, quantity)` | payable : `value = prix × quantité`, montant **exact** ; si `amount` dépasse l'annonce : `TOKENS_UNAVAILABLE` avec la quantité max |
| `propertyService.sellShares({propertyId, quantity, pricePerShareEth}, {onStep})` | `setApprovalForAll` puis `createListing` | 2 étapes ; `onStep({step: 1\|2, status})` |
| `propertyService.cancelListing(listingId)` | `marketplace.cancelListing` | |
| `propertyService.getTokenBalance(id, account)` | `realEstateToken.getTokenBalance` | |
| `propertyService.getPortfolio(account)` | `realEstateToken.getPortfolio` | `[{property, balance, ownershipPercent}]` |
| `propertyService.getAdminProperties()` | `getAllProperties()` | **extension admin** |
| `propertyService.createProperty(input)` | `createProperty(name, location, metadataURI, totalSupply, initialHolder)` | transaction admin |
| `propertyService.publishProperty(id, {quantity, pricePerShareEth}, {onStep})` | `setApprovalForAll` puis `createListing` | transaction admin, 2 étapes |
| `incomeService.getClaimableIncome(id, account)` | `getTotalPendingDividends(id, investor)` | |
| `incomeService.getDistributionHistory(id, account?)` | `getPropertyDistributions(id)` + `getDistribution` + `hasClaimed` + `getPendingDividend` | champs optionnels `myClaimed`, `claimedAt`, `claimTxHash`, `txHash` déduits des événements |
| `incomeService.claimIncome(id, {onProgress, onSubmitted})` | `claimDividend(id, distributionId)` | **une transaction par distribution** ; `onProgress({done,total})` ; en cas d'échec partiel : `error.partial = {claimedRaw, txHashes, done, total}` |
| `incomeService.approvePaymentToken(amount, {onSubmitted})` | `approve(token, distributor, amount)` | **étape 1** du dépôt admin ; attendre le receipt |
| `incomeService.depositRentalIncome(id, amount, {onSubmitted})` | `depositRentalIncome(id, amount)` | **étape 2**, non payable, `DEPOSITOR_ROLE` ; renvoie `{distributionId, txHash}` |
| `incomeService.getAllDistributions()` | indexation de `RentalIncomeDeposited` | **extension admin** |

Les alias `propertyService.admin.*` et `incomeService.admin.*` exposent les mêmes fonctions que
les fonctions de premier niveau. Les paramètres `{onSubmitted}` / `{onProgress}` / `{onStep}` sont
facultatifs côté façade : les implémentations réelles doivent les appeler si fournis.

### Codes d'erreur normalisés

`ERROR_CODES` (`src/services/errors.js`) : `WALLET_NOT_INSTALLED`, `WALLET_NOT_CONNECTED`,
`USER_REJECTED`, `WRONG_NETWORK`, `INSUFFICIENT_FUNDS`, `TOKENS_UNAVAILABLE`, `INVALID_INPUT`,
`UNAUTHORIZED`, `NOTHING_TO_CLAIM`, `TX_REVERTED`, `RPC_ERROR`, `CONTRACT_UNAVAILABLE`,
`INCORRECT_PAYMENT`, `LISTING_INACTIVE`, `SELLER_BALANCE_TOO_LOW`, `CONTRACT_PAUSED`,
`ALREADY_CLAIMED`, `UNKNOWN` — chacun avec un message français dans `ERROR_MESSAGES`.

## Design system

- Couleurs : navy `#0F2A4A`, émeraude `#10B981`, indigo `#6366F1`, or `#C9A227`, rouge `#DC2626`,
  ambre `#F59E0B`, plus une palette de données harmonieuse à 6 couleurs pour les graphiques.
- Polices auto-hébergées : Inter Variable (texte) et Plus Jakarta Sans (titres, chiffres) ;
  Playfair Display est réservé au mot-symbole du logo.
- Fond clair `#F7F9FC` avec une « aurore » radiale émeraude/indigo discrète ; cartes blanches,
  rayons 20–24 px, ombres très douces, bordures quasi invisibles, grille « bento ».
- Jetons sémantiques pilotés par variables CSS (`bg-surface`, `bg-raised`, `text-ink`, `border-line`…)
  pour un mode sombre complet (classe `dark` sur `<html>`, bouton soleil/lune dans la navbar).
- Montants en chiffres tabulaires (`tabular-nums lining-nums`) ; prix des parts en ETH, revenus avec
  le symbole de `VITE_PAYMENT_TOKEN_SYMBOL` ; effets de verre dépoli sur la navbar et le panneau
  d'achat.

### Écrans

- **Accueil** : hero, chiffres clés, biens à la une, fonctionnement, engagements.
- **Marketplace** : recherche et filtres sur le bandeau, vues Grille/Liste/Carte illustrée,
  comparateur 2–3 biens.
- **Bien** : indicateurs, répartition, historique des distributions, panneau d'achat (annonce la
  moins chère, quantité maximale de l'annonce, paiement en ETH).
- **Tableau de bord** : valeur au prix d'achat en ETH, revenus en attente/perçus en MRI, revenus
  mensuels empilés, répartition, calendrier des distributions, revenus à réclamer, activité.
- **Portefeuille** : vues cartes/tableau, tri, performance, export CSV, **revente en 2 étapes**
  (autoriser le marché puis publier l'annonce) et liste « Mes annonces » avec annulation.
- **Administration** : création d'un bien (nom, localisation, metadataURI, quantité initiale,
  détenteur initial), publication d'annonce en 2 étapes, dépôt de revenus en 2 étapes.

## Crédits

Photos : [Pexels](https://www.pexels.com) (liste complète et dimensions dans
`public/images/README.md`). Illustrations et logos SVG créés pour le projet.

> Avertissement : projet de démonstration à but pédagogique. Il ne constitue pas un conseil en
> investissement ; investir dans l'immobilier fractionné comporte un risque de perte en capital.
